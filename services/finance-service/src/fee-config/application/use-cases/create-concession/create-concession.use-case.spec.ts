import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type { IAdmissionLookupPort } from '../../../../platform/admission-lookup/admission-lookup.port.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { CreateConcessionUseCase } from './create-concession.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')
const FROM = new Date('2026-12-01T00:00:00.000Z')
const TO = new Date('2027-06-30T00:00:00.000Z')

const ACTIVE_FEE_TYPE: FeeTypeRecord = {
  id: 'ft-spp',
  code: 'SPP_BULANAN',
  name: 'SPP Bulanan',
  fundId: 'fund-spp',
  categoryId: 'cat-spp',
  receivableCoaId: 'coa-1201',
  revenueCoaId: 'coa-4101',
  billingCycle: 'MONTHLY',
  defaultAmountCents: 150_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function buildDeps(overrides?: {
  feeType?: FeeTypeRecord | null
  studentId?: string | null
  hasApplicant?: boolean
  auditImpl?: () => Promise<void>
}) {
  const feeConfigs = {
    findFeeTypeById: vi
      .fn()
      .mockResolvedValue(
        overrides?.feeType !== undefined ? overrides.feeType : ACTIVE_FEE_TYPE,
      ),
    createConcession: vi.fn((input) =>
      Promise.resolve({
        id: 'conc-1',
        ...input,
        createdAt: NOW,
        updatedAt: NOW,
      }),
    ),
  } as unknown as IFeeConfigRepository

  const studentLookup = {
    findStudentIdByUserId: vi
      .fn()
      .mockResolvedValue(
        overrides?.studentId !== undefined ? overrides.studentId : 'student-1',
      ),
  } as unknown as IStudentLookupPort

  const findByUserIds = vi.fn().mockResolvedValue(
    overrides?.hasApplicant
      ? [
          {
            id: 'app-1',
            userId: 'user-applicant-1',
            registrationNumber: 'PPDB-001',
            fullName: 'Calon Santri',
            status: 'ACCEPTED',
            waveId: 'wave-1',
            waveName: 'Gelombang 1',
            targetGradeId: null,
          },
        ]
      : [],
  )
  const admissionLookup = {
    findByUserIds,
  } as unknown as IAdmissionLookupPort

  const auditCreate = vi.fn(overrides?.auditImpl ?? (() => Promise.resolve()))
  const auditLog: IAuditLogPort = { create: auditCreate }

  return {
    useCase: new CreateConcessionUseCase(
      feeConfigs,
      studentLookup,
      admissionLookup,
      auditLog,
    ),
    auditCreate,
    findByUserIds,
  }
}

describe('CreateConcessionUseCase', () => {
  const validInput = {
    userId: 'user-student-1',
    feeTypeId: ACTIVE_FEE_TYPE.id,
    discountType: 'PERCENTAGE' as const,
    discountValueCents: 100_00n,
    effectiveFrom: FROM,
    effectiveTo: TO,
    reason: ' Anak Guru ',
    actorId: 'user-treasurer',
  }

  it('creates a concession and writes an AuditLog entry', async () => {
    const { useCase, auditCreate, findByUserIds } = buildDeps()

    const created = await useCase.execute(validInput)

    expect(created.reason).toBe('Anak Guru')
    expect(created.approvedBy).toBe('user-treasurer')
    expect(created.isActive).toBe(true)
    expect(findByUserIds).not.toHaveBeenCalled()
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-treasurer',
        action: 'finance-fee-configs.create-concession',
        resource: 'finance-fee-configs',
        resourceId: 'conc-1',
      }),
    )
  })

  it('succeeds even if AuditLog write fails post-commit', async () => {
    const { useCase } = buildDeps({
      auditImpl: () => Promise.reject(new Error('audit down')),
    })

    const created = await useCase.execute(validInput)

    expect(created.id).toBe('conc-1')
  })

  it('allows applicant users found via IAdmissionLookupPort when not yet in student-service', async () => {
    const { useCase, findByUserIds } = buildDeps({
      studentId: null,
      hasApplicant: true,
    })

    const created = await useCase.execute({
      ...validInput,
      userId: 'user-applicant-1',
    })

    expect(created.userId).toBe('user-applicant-1')
    expect(findByUserIds).toHaveBeenCalledWith(['user-applicant-1'])
  })

  it('rejects missing feeType or user absent in both student and admission lookups with 404', async () => {
    await expect(
      buildDeps({ feeType: null }).useCase.execute(validInput),
    ).rejects.toThrow(NotFoundException)

    await expect(
      buildDeps({ studentId: null, hasApplicant: false }).useCase.execute(
        validInput,
      ),
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects inactive feeType, invalid percentage/fixed discount, inverted dates, and empty reason with 400', async () => {
    await expect(
      buildDeps({
        feeType: { ...ACTIVE_FEE_TYPE, isActive: false },
      }).useCase.execute(validInput),
    ).rejects.toThrow(ApiBadRequestException)

    const { useCase } = buildDeps()

    await expect(
      useCase.execute({ ...validInput, discountValueCents: 0n }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, discountValueCents: 100_01n }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({
        ...validInput,
        discountType: 'FIXED_AMOUNT',
        discountValueCents: 0n,
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({
        ...validInput,
        effectiveTo: new Date('2026-11-30T00:00:00.000Z'),
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, reason: '   ' }),
    ).rejects.toThrow(BadRequestException)
  })
})
