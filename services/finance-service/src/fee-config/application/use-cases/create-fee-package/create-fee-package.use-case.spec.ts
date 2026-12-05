import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
} from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { CreateFeePackageUseCase } from './create-fee-package.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const FT_GEDUNG: FeeTypeRecord = {
  id: 'ft-gedung',
  code: 'PPDB_GEDUNG',
  name: 'Biaya Gedung',
  fundId: 'fund-ppdb',
  categoryId: 'cat-gedung',
  receivableCoaId: 'coa-1202',
  revenueCoaId: 'coa-4102',
  billingCycle: 'ONE_TIME',
  defaultAmountCents: 900_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const FT_SERAGAM: FeeTypeRecord = {
  ...FT_GEDUNG,
  id: 'ft-seragam',
  code: 'PPDB_SERAGAM',
  name: 'Biaya Seragam',
  defaultAmountCents: 400_000_00n,
}

const FT_INACTIVE: FeeTypeRecord = {
  ...FT_GEDUNG,
  id: 'ft-inactive',
  code: 'PPDB_OLD',
  isActive: false,
}

function buildUseCase(overrides?: {
  existingPackage?: FeePackageRecord | null
  feeTypes?: FeeTypeRecord[]
}) {
  const feeTypesList = overrides?.feeTypes ?? [
    FT_GEDUNG,
    FT_SERAGAM,
    FT_INACTIVE,
  ]
  const repo = {
    findFeePackageByCode: vi
      .fn()
      .mockResolvedValue(overrides?.existingPackage ?? null),
    findFeeTypesByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(feeTypesList.filter((ft) => ids.includes(ft.id))),
    ),
    createFeePackage: vi.fn((input) =>
      Promise.resolve({
        id: 'pkg-1',
        code: input.code,
        name: input.name,
        description: input.description,
        maxInstallmentSemesters: input.maxInstallmentSemesters,
        isActive: input.isActive,
        deletedAt: null,
        createdAt: NOW,
        updatedAt: NOW,
        items: input.items.map(
          (
            item: { feeTypeId: string; amountCents: bigint; sortOrder: number },
            idx: number,
          ) => ({
            id: `item-${idx + 1}`,
            feePackageId: 'pkg-1',
            ...item,
            createdAt: NOW,
            updatedAt: NOW,
          }),
        ),
      }),
    ),
  } as unknown as IFeeConfigRepository

  return new CreateFeePackageUseCase(repo)
}

describe('CreateFeePackageUseCase', () => {
  const validInput = {
    code: ' PAKET_PPDB ',
    name: ' Paket Daftar Ulang ',
    description: ' Gedung dan Seragam ',
    maxInstallmentSemesters: 4,
    items: [
      { feeTypeId: FT_GEDUNG.id, amountCents: 900_000_00n, sortOrder: 1 },
      { feeTypeId: FT_SERAGAM.id, amountCents: 400_000_00n, sortOrder: 2 },
    ],
  }

  it('creates a multi-semester fee package with valid active fee type items', async () => {
    const useCase = buildUseCase()

    const created = await useCase.execute(validInput)

    expect(created.code).toBe('PAKET_PPDB')
    expect(created.maxInstallmentSemesters).toBe(4)
    expect(created.items).toHaveLength(2)
  })

  it('rejects maxInstallmentSemesters < 1, empty items, duplicate feeTypeIds, and non-positive amounts with 400', async () => {
    const useCase = buildUseCase()

    await expect(
      useCase.execute({ ...validInput, maxInstallmentSemesters: 0 }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(useCase.execute({ ...validInput, items: [] })).rejects.toThrow(
      ApiBadRequestException,
    )

    await expect(
      useCase.execute({
        ...validInput,
        items: [
          { feeTypeId: FT_GEDUNG.id, amountCents: 900_000_00n },
          { feeTypeId: FT_GEDUNG.id, amountCents: 100_000_00n },
        ],
      }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({
        ...validInput,
        items: [{ feeTypeId: FT_GEDUNG.id, amountCents: 0n }],
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects missing feeTypeId with 404 and inactive feeType with 400', async () => {
    const useCase = buildUseCase()

    await expect(
      useCase.execute({
        ...validInput,
        items: [{ feeTypeId: 'missing-ft', amountCents: 100_000_00n }],
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        ...validInput,
        items: [{ feeTypeId: FT_INACTIVE.id, amountCents: 100_000_00n }],
      }),
    ).rejects.toThrow(ApiBadRequestException)
  })

  it('rejects duplicate package code with 409', async () => {
    const useCase = buildUseCase({
      existingPackage: {
        id: 'pkg-existing',
        code: 'PAKET_PPDB',
        name: 'Existing',
        description: null,
        maxInstallmentSemesters: 4,
        isActive: true,
        deletedAt: null,
        createdAt: NOW,
        updatedAt: NOW,
        items: [],
      },
    })

    await expect(useCase.execute(validInput)).rejects.toThrow(ConflictException)
  })
})
