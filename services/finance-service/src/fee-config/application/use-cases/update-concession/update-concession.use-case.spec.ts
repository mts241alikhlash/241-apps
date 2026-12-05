import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { UpdateConcessionUseCase } from './update-concession.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const EXISTING: StudentFeeConcessionRecord = {
  id: 'conc-1',
  userId: 'user-student-1',
  feeTypeId: 'ft-spp',
  discountType: 'FIXED_AMOUNT',
  discountValueCents: 50_000_00n,
  effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
  effectiveTo: new Date('2027-06-30T00:00:00.000Z'),
  reason: 'Keringanan awal',
  isActive: true,
  approvedBy: 'user-treasurer-old',
  createdAt: NOW,
  updatedAt: NOW,
}

function buildDeps(overrides?: {
  existing?: StudentFeeConcessionRecord | null
  auditImpl?: () => Promise<void>
}) {
  const feeConfigs = {
    findConcessionById: vi
      .fn()
      .mockResolvedValue(
        overrides?.existing !== undefined ? overrides.existing : EXISTING,
      ),
    updateConcession: vi.fn((_id: string, input: Record<string, unknown>) => {
      const defined = Object.fromEntries(
        Object.entries(input).filter(([, value]) => value !== undefined),
      )
      return Promise.resolve({ ...EXISTING, ...defined })
    }),
  } as unknown as IFeeConfigRepository

  const auditCreate = vi.fn(overrides?.auditImpl ?? (() => Promise.resolve()))
  const auditLog: IAuditLogPort = { create: auditCreate }

  return {
    useCase: new UpdateConcessionUseCase(feeConfigs, auditLog),
    auditCreate,
  }
}

describe('UpdateConcessionUseCase', () => {
  it('updates concession, sets approvedBy, and logs to AuditLog', async () => {
    const { useCase, auditCreate } = buildDeps()

    const updated = await useCase.execute('conc-1', {
      discountType: 'PERCENTAGE',
      discountValueCents: 50_00n,
      effectiveTo: null,
      reason: 'Beasiswa yatim',
      actorId: 'user-treasurer-new',
    })

    expect(updated.discountType).toBe('PERCENTAGE')
    expect(updated.discountValueCents).toBe(50_00n)
    expect(updated.effectiveTo).toBeNull()
    expect(updated.approvedBy).toBe('user-treasurer-new')
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-treasurer-new',
        action: 'finance-fee-configs.update-concession',
        resource: 'finance-fee-configs',
        resourceId: 'conc-1',
      }),
    )
  })

  it('rejects missing concession (404), combined invalid percentage (400), inverted dates (400), and empty reason (400)', async () => {
    await expect(
      buildDeps({ existing: null }).useCase.execute('missing', {
        isActive: false,
        actorId: 'user-treasurer',
      }),
    ).rejects.toThrow(NotFoundException)

    const { useCase } = buildDeps()

    await expect(
      useCase.execute('conc-1', {
        discountType: 'PERCENTAGE',
        actorId: 'user-treasurer',
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute('conc-1', {
        effectiveTo: new Date('2026-11-01T00:00:00.000Z'),
        actorId: 'user-treasurer',
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute('conc-1', {
        effectiveFrom: new Date('2027-07-01T00:00:00.000Z'),
        actorId: 'user-treasurer',
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute('conc-1', {
        reason: '   ',
        actorId: 'user-treasurer',
      }),
    ).rejects.toThrow(BadRequestException)
  })
})
