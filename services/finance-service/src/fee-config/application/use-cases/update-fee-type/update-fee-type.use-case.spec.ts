import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../../fund/domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { UpdateFeeTypeUseCase } from './update-fee-type.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const EXISTING: FeeTypeRecord = {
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

const FUND: Fund = {
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CATEGORY: TransactionCategory = {
  id: 'cat-spp',
  fundId: 'fund-spp',
  code: 'UANG_SPP',
  name: 'Uang SPP',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: 'coa-4101',
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const RECEIVABLE_COA: Account = {
  id: 'coa-1201',
  code: '1201',
  name: 'Piutang SPP',
  type: 'ASSET',
  normalBalance: 'DEBIT',
  restriction: null,
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const REVENUE_COA: Account = {
  id: 'coa-4101',
  code: '4101',
  name: 'Pendapatan SPP',
  type: 'REVENUE',
  normalBalance: 'CREDIT',
  restriction: 'UNRESTRICTED',
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function buildDeps(overrides?: {
  existing?: FeeTypeRecord | null
  duplicateCode?: FeeTypeRecord | null
  fund?: Fund | null
  category?: TransactionCategory | null
}) {
  const feeConfigs = {
    findFeeTypeById: vi
      .fn()
      .mockResolvedValue(
        overrides?.existing !== undefined ? overrides.existing : EXISTING,
      ),
    findFeeTypeByCode: vi
      .fn()
      .mockResolvedValue(overrides?.duplicateCode ?? null),
    updateFeeType: vi.fn((_id: string, input) =>
      Promise.resolve({ ...EXISTING, ...input }),
    ),
  } as unknown as IFeeConfigRepository

  const funds = {
    findById: vi
      .fn()
      .mockResolvedValue(overrides?.fund !== undefined ? overrides.fund : FUND),
  } as unknown as IFundRepository

  const categories = {
    findById: vi
      .fn()
      .mockResolvedValue(
        overrides?.category !== undefined ? overrides.category : CATEGORY,
      ),
  } as unknown as ITransactionCategoryRepository

  const accounts = {
    findById: vi.fn((id: string) =>
      Promise.resolve(
        id === RECEIVABLE_COA.id
          ? RECEIVABLE_COA
          : id === REVENUE_COA.id
            ? REVENUE_COA
            : null,
      ),
    ),
  } as unknown as IAccountRepository

  return new UpdateFeeTypeUseCase(feeConfigs, funds, categories, accounts)
}

describe('UpdateFeeTypeUseCase', () => {
  it('updates fee type fields cleanly', async () => {
    const useCase = buildDeps()

    const updated = await useCase.execute('ft-1', {
      name: 'SPP Bulanan Baru',
      defaultAmountCents: 175_000_00n,
    })

    expect(updated.name).toBe('SPP Bulanan Baru')
    expect(updated.defaultAmountCents).toBe(175_000_00n)
  })

  it('rejects missing fee type with 404 and duplicate code with 409', async () => {
    await expect(
      buildDeps({ existing: null }).execute('missing', { name: 'X' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      buildDeps({ duplicateCode: { ...EXISTING, id: 'ft-2' } }).execute(
        'ft-1',
        { code: 'TAKEN' },
      ),
    ).rejects.toThrow(ConflictException)
  })

  it('rejects switching to OUTFLOW category or empty code/negative amount with 400', async () => {
    await expect(
      buildDeps({
        category: { ...CATEGORY, direction: 'OUTFLOW' },
      }).execute('ft-1', { categoryId: 'cat-out' }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(buildDeps().execute('ft-1', { code: '  ' })).rejects.toThrow(
      BadRequestException,
    )

    await expect(
      buildDeps().execute('ft-1', { defaultAmountCents: -10n }),
    ).rejects.toThrow(BadRequestException)
  })
})
