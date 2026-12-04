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
import { CreateFeeTypeUseCase } from './create-fee-type.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SPP_FUND: Fund = {
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP & Operasional',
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

const SAVINGS_FUND: Fund = {
  ...SPP_FUND,
  id: 'fund-tab',
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  isSystem: true,
}

const INFLOW_CATEGORY: TransactionCategory = {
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

const OUTFLOW_CATEGORY: TransactionCategory = {
  ...INFLOW_CATEGORY,
  id: 'cat-out',
  code: 'OPERASIONAL',
  direction: 'OUTFLOW',
  coaAccountId: 'coa-5106',
}

const RECEIVABLE_COA: Account = {
  id: 'coa-1201',
  code: '1201',
  name: 'Piutang SPP',
  type: 'ASSET',
  normalBalance: 'DEBIT',
  restriction: null,
  parentId: 'coa-1200',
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
  funds?: Record<string, Fund>
  categories?: Record<string, TransactionCategory>
  accounts?: Record<string, Account>
  existingByCode?: FeeTypeRecord | null
}) {
  const fundsMap = overrides?.funds ?? {
    [SPP_FUND.id]: SPP_FUND,
    [SAVINGS_FUND.id]: SAVINGS_FUND,
  }
  const categoriesMap = overrides?.categories ?? {
    [INFLOW_CATEGORY.id]: INFLOW_CATEGORY,
    [OUTFLOW_CATEGORY.id]: OUTFLOW_CATEGORY,
  }
  const accountsMap = overrides?.accounts ?? {
    [RECEIVABLE_COA.id]: RECEIVABLE_COA,
    [REVENUE_COA.id]: REVENUE_COA,
  }

  const feeConfigs = {
    findFeeTypeByCode: vi
      .fn()
      .mockResolvedValue(overrides?.existingByCode ?? null),
    createFeeType: vi.fn((input) =>
      Promise.resolve({
        id: 'ft-1',
        ...input,
        deletedAt: null,
        createdAt: NOW,
        updatedAt: NOW,
      }),
    ),
  } as unknown as IFeeConfigRepository

  const funds = {
    findById: vi.fn((id: string) => Promise.resolve(fundsMap[id] ?? null)),
  } as unknown as IFundRepository

  const categories = {
    findById: vi.fn((id: string) => Promise.resolve(categoriesMap[id] ?? null)),
  } as unknown as ITransactionCategoryRepository

  const accounts = {
    findById: vi.fn((id: string) => Promise.resolve(accountsMap[id] ?? null)),
  } as unknown as IAccountRepository

  return {
    useCase: new CreateFeeTypeUseCase(feeConfigs, funds, categories, accounts),
    feeConfigs,
  }
}

describe('CreateFeeTypeUseCase', () => {
  const validInput = {
    code: ' SPP_MAHAD ',
    name: " SPP Ma'had ",
    fundId: SPP_FUND.id,
    categoryId: INFLOW_CATEGORY.id,
    receivableCoaId: RECEIVABLE_COA.id,
    revenueCoaId: REVENUE_COA.id,
    billingCycle: 'MONTHLY' as const,
    defaultAmountCents: 200_000_00n,
  }

  it('creates a valid fee type bound to an operational fund and inflow category', async () => {
    const { useCase } = buildDeps()

    const created = await useCase.execute(validInput)

    expect(created.code).toBe('SPP_MAHAD')
    expect(created.name).toBe("SPP Ma'had")
    expect(created.defaultAmountCents).toBe(200_000_00n)
    expect(created.isActive).toBe(true)
  })

  it('rejects a SAVINGS fund or OUTFLOW category with 400', async () => {
    const { useCase } = buildDeps()

    await expect(
      useCase.execute({ ...validInput, fundId: SAVINGS_FUND.id }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, categoryId: OUTFLOW_CATEGORY.id }),
    ).rejects.toThrow(ApiBadRequestException)
  })

  it('rejects category belonging to a different fund with 400', async () => {
    const otherCategory: TransactionCategory = {
      ...INFLOW_CATEGORY,
      id: 'cat-other-fund',
      fundId: 'fund-ppdb',
    }
    const { useCase } = buildDeps({
      categories: { [otherCategory.id]: otherCategory },
    })

    await expect(
      useCase.execute({ ...validInput, categoryId: otherCategory.id }),
    ).rejects.toThrow(ApiBadRequestException)
  })

  it('rejects missing fund, category, or COA with 404', async () => {
    const { useCase } = buildDeps()

    await expect(
      useCase.execute({ ...validInput, fundId: 'missing-fund' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({ ...validInput, categoryId: 'missing-cat' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({ ...validInput, receivableCoaId: 'missing-coa' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({ ...validInput, revenueCoaId: 'missing-coa' }),
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects invalid receivable/revenue COA type, non-posting, or inactive accounts with 400', async () => {
    const headerAsset: Account = {
      ...RECEIVABLE_COA,
      id: 'coa-1200',
      isPosting: false,
    }
    const inactiveRevenue: Account = {
      ...REVENUE_COA,
      id: 'coa-4109',
      isActive: false,
    }
    const { useCase } = buildDeps({
      accounts: {
        [RECEIVABLE_COA.id]: RECEIVABLE_COA,
        [REVENUE_COA.id]: REVENUE_COA,
        [headerAsset.id]: headerAsset,
        [inactiveRevenue.id]: inactiveRevenue,
      },
    })

    await expect(
      useCase.execute({ ...validInput, receivableCoaId: REVENUE_COA.id }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, receivableCoaId: headerAsset.id }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, revenueCoaId: RECEIVABLE_COA.id }),
    ).rejects.toThrow(ApiBadRequestException)

    await expect(
      useCase.execute({ ...validInput, revenueCoaId: inactiveRevenue.id }),
    ).rejects.toThrow(ApiBadRequestException)
  })

  it('rejects duplicate code with 409 and negative defaultAmount or empty strings with 400', async () => {
    const duplicate = buildDeps({
      existingByCode: {
        id: 'existing',
        code: 'SPP_MAHAD',
        name: 'Existing',
        fundId: SPP_FUND.id,
        categoryId: INFLOW_CATEGORY.id,
        receivableCoaId: RECEIVABLE_COA.id,
        revenueCoaId: REVENUE_COA.id,
        billingCycle: 'MONTHLY',
        defaultAmountCents: 100_000_00n,
        isActive: true,
        deletedAt: null,
        createdAt: NOW,
        updatedAt: NOW,
      },
    })

    await expect(duplicate.useCase.execute(validInput)).rejects.toThrow(
      ConflictException,
    )

    const fresh = buildDeps()
    await expect(
      fresh.useCase.execute({ ...validInput, code: '   ' }),
    ).rejects.toThrow(BadRequestException)
    await expect(
      fresh.useCase.execute({ ...validInput, defaultAmountCents: -1n }),
    ).rejects.toThrow(BadRequestException)
  })
})
