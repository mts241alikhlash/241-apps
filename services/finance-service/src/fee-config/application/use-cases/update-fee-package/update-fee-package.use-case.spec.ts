import { ConflictException, NotFoundException } from '@nestjs/common'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
} from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { UpdateFeePackageUseCase } from './update-fee-package.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const FT_ACTIVE: FeeTypeRecord = {
  id: 'ft-1',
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

const EXISTING_PACKAGE: FeePackageRecord = {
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
      sortOrder: 0,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
}

function buildUseCase(overrides?: {
  existing?: FeePackageRecord | null
  duplicateCode?: FeePackageRecord | null
  feeTypes?: FeeTypeRecord[]
}) {
  const feeTypesList = overrides?.feeTypes ?? [FT_ACTIVE]
  const repo = {
    findFeePackageById: vi
      .fn()
      .mockResolvedValue(
        overrides?.existing !== undefined
          ? overrides.existing
          : EXISTING_PACKAGE,
      ),
    findFeePackageByCode: vi
      .fn()
      .mockResolvedValue(overrides?.duplicateCode ?? null),
    findFeeTypesByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(feeTypesList.filter((ft) => ids.includes(ft.id))),
    ),
    updateFeePackage: vi.fn((_id: string, input) =>
      Promise.resolve({
        ...EXISTING_PACKAGE,
        ...input,
        items: input.items
          ? input.items.map(
              (
                item: {
                  feeTypeId: string
                  amountCents: bigint
                  sortOrder: number
                },
                idx: number,
              ) => ({
                id: `item-new-${idx + 1}`,
                feePackageId: 'pkg-1',
                ...item,
                createdAt: NOW,
                updatedAt: NOW,
              }),
            )
          : EXISTING_PACKAGE.items,
      }),
    ),
  } as unknown as IFeeConfigRepository

  return new UpdateFeePackageUseCase(repo)
}

describe('UpdateFeePackageUseCase', () => {
  it('updates package metadata and replaces items when provided', async () => {
    const useCase = buildUseCase()

    const updated = await useCase.execute('pkg-1', {
      name: 'Paket Baru',
      maxInstallmentSemesters: 6,
      items: [{ feeTypeId: FT_ACTIVE.id, amountCents: 1_000_000_00n }],
    })

    expect(updated.name).toBe('Paket Baru')
    expect(updated.maxInstallmentSemesters).toBe(6)
    expect(updated.items[0]?.amountCents).toBe(1_000_000_00n)
  })

  it('rejects missing package (404), duplicate code (409), and invalid semesters/empty items (400)', async () => {
    await expect(
      buildUseCase({ existing: null }).execute('missing', { name: 'X' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      buildUseCase({
        duplicateCode: { ...EXISTING_PACKAGE, id: 'pkg-2' },
      }).execute('pkg-1', { code: 'TAKEN' }),
    ).rejects.toThrow(ConflictException)

    await expect(
      buildUseCase().execute('pkg-1', { maxInstallmentSemesters: 0 }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      buildUseCase().execute('pkg-1', { items: [] }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      buildUseCase({
        existing: { ...EXISTING_PACKAGE, isActive: false },
        feeTypes: [{ ...FT_ACTIVE, isActive: false }],
      }).execute('pkg-1', { isActive: true }),
    ).rejects.toThrow(ApiBadRequestException)
  })
})
