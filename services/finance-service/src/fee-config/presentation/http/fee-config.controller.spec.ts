import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { UpdateStudentFeeConcessionRequestDto } from './dto/concession.dto.js'
import { UpdateFeePackageRequestDto } from './dto/fee-package.dto.js'
import { UpdateFeeTypeRequestDto } from './dto/fee-type.dto.js'
import type { CreateConcessionUseCase } from '../../application/use-cases/create-concession/create-concession.use-case.js'
import type { CreateFeePackageUseCase } from '../../application/use-cases/create-fee-package/create-fee-package.use-case.js'
import type { CreateFeeTypeUseCase } from '../../application/use-cases/create-fee-type/create-fee-type.use-case.js'
import type { ListConcessionsUseCase } from '../../application/use-cases/list-concessions/list-concessions.use-case.js'
import type { ListFeePackagesUseCase } from '../../application/use-cases/list-fee-packages/list-fee-packages.use-case.js'
import type { ListFeeTypesUseCase } from '../../application/use-cases/list-fee-types/list-fee-types.use-case.js'
import type { UpdateConcessionUseCase } from '../../application/use-cases/update-concession/update-concession.use-case.js'
import type { UpdateFeePackageUseCase } from '../../application/use-cases/update-fee-package/update-fee-package.use-case.js'
import type { UpdateFeeTypeUseCase } from '../../application/use-cases/update-fee-type/update-fee-type.use-case.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../../domain/entities/fee-config.entity.js'
import { FeePackageController } from './fee-package.controller.js'
import { FeeTypeController } from './fee-type.controller.js'
import { StudentFeeConcessionController } from './student-fee-concession.controller.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_FEE_TYPE: FeeTypeRecord = {
  id: 'ft-1',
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

const SAMPLE_PACKAGE: FeePackageRecord = {
  id: 'pkg-1',
  code: 'PAKET_PPDB',
  name: 'Paket PPDB',
  description: null,
  maxInstallmentSemesters: 4,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
  items: [
    {
      id: 'item-1',
      feePackageId: 'pkg-1',
      feeTypeId: 'ft-1',
      amountCents: 900_000_00n,
      sortOrder: 1,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
}

const SAMPLE_CONCESSION: StudentFeeConcessionRecord = {
  id: 'conc-1',
  userId: 'user-student-1',
  feeTypeId: 'ft-1',
  discountType: 'PERCENTAGE',
  discountValueCents: 50_00n,
  effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
  effectiveTo: null,
  reason: 'Beasiswa',
  isActive: true,
  approvedBy: 'user-treasurer',
  createdAt: NOW,
  updatedAt: NOW,
}

describe('FeeConfig Controllers', () => {
  const reflector = new Reflector()

  it('maps FeeType DTOs without deletedAt and enforces finance-fee-configs permissions', async () => {
    const controller = new FeeTypeController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_FEE_TYPE]),
      } as unknown as ListFeeTypesUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_FEE_TYPE),
      } as unknown as CreateFeeTypeUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_FEE_TYPE),
      } as unknown as UpdateFeeTypeUseCase,
    )

    const listed = await controller.list({})
    expect(listed[0]?.defaultAmount).toBe(150000)
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0]?.createdAt).toBe(NOW.toISOString())

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeeTypeController.prototype.list,
      ),
    ).toEqual(['finance-fee-configs.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeeTypeController.prototype.create,
      ),
    ).toEqual(['finance-fee-configs.manage'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeeTypeController.prototype.update,
      ),
    ).toEqual(['finance-fee-configs.manage'])
  })

  it('maps FeePackage DTOs without deletedAt and enforces permissions', async () => {
    const controller = new FeePackageController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_PACKAGE]),
      } as unknown as ListFeePackagesUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PACKAGE),
      } as unknown as CreateFeePackageUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PACKAGE),
      } as unknown as UpdateFeePackageUseCase,
    )

    const listed = await controller.list({})
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0]?.items[0]?.amount).toBe(900000)

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeePackageController.prototype.list,
      ),
    ).toEqual(['finance-fee-configs.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeePackageController.prototype.create,
      ),
    ).toEqual(['finance-fee-configs.manage'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FeePackageController.prototype.update,
      ),
    ).toEqual(['finance-fee-configs.manage'])
  })

  it('maps StudentFeeConcession DTOs, forwards actorId, and enforces permissions', async () => {
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_CONCESSION)
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const controller = new StudentFeeConcessionController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_CONCESSION]),
      } as unknown as ListConcessionsUseCase,
      { execute: createExecute } as unknown as CreateConcessionUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CONCESSION),
      } as unknown as UpdateConcessionUseCase,
      config,
    )

    const user = { id: 'user-treasurer' } as AuthenticatedUser
    const created = await controller.create(user, {
      userId: 'user-student-1',
      feeTypeId: 'ft-1',
      discountType: 'PERCENTAGE',
      discountValue: 50,
      effectiveFrom: '2026-12-01',
      reason: 'Beasiswa',
    })

    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 'user-treasurer',
        discountValueCents: 50_00n,
      }),
    )
    expect(created.discountValue).toBe(50)
    expect(created.effectiveFrom).toBe('2026-12-01T00:00:00.000Z')
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        StudentFeeConcessionController.prototype.list,
      ),
    ).toEqual(['finance-fee-configs.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        StudentFeeConcessionController.prototype.create,
      ),
    ).toEqual(['finance-fee-configs.manage'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        StudentFeeConcessionController.prototype.update,
      ),
    ).toEqual(['finance-fee-configs.manage'])
  })

  it('rejects explicit null on non-nullable PATCH DTO fields while allowing nullable clear-to-null fields', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    })

    const rejectNullCases: {
      metatype:
        | typeof UpdateFeeTypeRequestDto
        | typeof UpdateFeePackageRequestDto
        | typeof UpdateStudentFeeConcessionRequestDto
      payload: Record<string, unknown>
    }[] = [
      { metatype: UpdateFeeTypeRequestDto, payload: { code: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { name: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { fundId: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { categoryId: null } },
      {
        metatype: UpdateFeeTypeRequestDto,
        payload: { receivableCoaId: null },
      },
      { metatype: UpdateFeeTypeRequestDto, payload: { revenueCoaId: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { billingCycle: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { defaultAmount: null } },
      { metatype: UpdateFeeTypeRequestDto, payload: { isActive: null } },
      { metatype: UpdateFeePackageRequestDto, payload: { code: null } },
      { metatype: UpdateFeePackageRequestDto, payload: { name: null } },
      {
        metatype: UpdateFeePackageRequestDto,
        payload: { maxInstallmentSemesters: null },
      },
      { metatype: UpdateFeePackageRequestDto, payload: { items: null } },
      { metatype: UpdateFeePackageRequestDto, payload: { isActive: null } },
      {
        metatype: UpdateStudentFeeConcessionRequestDto,
        payload: { discountType: null },
      },
      {
        metatype: UpdateStudentFeeConcessionRequestDto,
        payload: { discountValue: null },
      },
      {
        metatype: UpdateStudentFeeConcessionRequestDto,
        payload: { effectiveFrom: null },
      },
      {
        metatype: UpdateStudentFeeConcessionRequestDto,
        payload: { reason: null },
      },
      {
        metatype: UpdateStudentFeeConcessionRequestDto,
        payload: { isActive: null },
      },
    ]

    for (const testCase of rejectNullCases) {
      await expect(
        pipe.transform(testCase.payload, {
          type: 'body',
          metatype: testCase.metatype,
        }),
      ).rejects.toThrow(BadRequestException)
    }

    await expect(
      pipe.transform(
        { description: null },
        { type: 'body', metatype: UpdateFeePackageRequestDto },
      ),
    ).resolves.toEqual({ description: null })

    await expect(
      pipe.transform(
        { effectiveTo: null },
        { type: 'body', metatype: UpdateStudentFeeConcessionRequestDto },
      ),
    ).resolves.toEqual({ effectiveTo: null })
  })
})
