import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'
import { UpdateTransactionCategoryUseCase } from './update-transaction-category.use-case.js'

const FUND: Fund = {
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
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

const EXISTING: TransactionCategory = {
  id: 'cat-1',
  fundId: FUND.id,
  code: 'UANG_SPP',
  name: 'Uang SPP',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: 'coa-rev',
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

function makeCoa(id: string, type: Account['type']): Account {
  return {
    id,
    code: type === 'REVENUE' ? '4101' : '5101',
    name: type,
    type,
    normalBalance: type === 'REVENUE' ? 'CREDIT' : 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  }
}

describe('UpdateTransactionCategoryUseCase', () => {
  it('enforces CATEGORY_COA_MISMATCH on update when direction or coaAccountId changes', async () => {
    const rev = makeCoa('coa-rev', 'REVENUE')
    const exp = makeCoa('coa-exp', 'EXPENSE')

    const useCase = new UpdateTransactionCategoryUseCase(
      {
        findByIdInFund: vi.fn().mockResolvedValue(EXISTING),
        findByCodeInFund: vi.fn().mockResolvedValue(null),
        update: vi.fn((_id, data) => Promise.resolve({ ...EXISTING, ...data })),
      } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn().mockResolvedValue(FUND),
      } as unknown as IFundRepository,
      {
        findById: vi.fn((id: string) =>
          Promise.resolve([rev, exp].find((a) => a.id === id) ?? null),
        ),
      } as unknown as IAccountRepository,
    )

    await expect(
      useCase.execute({
        fundId: FUND.id,
        categoryId: EXISTING.id,
        direction: 'OUTFLOW',
      }),
    ).rejects.toMatchObject({ code: 'CATEGORY_COA_MISMATCH' })

    await expect(
      useCase.execute({
        fundId: FUND.id,
        categoryId: EXISTING.id,
        coaAccountId: exp.id,
      }),
    ).rejects.toMatchObject({ code: 'CATEGORY_COA_MISMATCH' })

    const updated = await useCase.execute({
      fundId: FUND.id,
      categoryId: EXISTING.id,
      direction: 'OUTFLOW',
      coaAccountId: exp.id,
    })
    expect(updated.direction).toBe('OUTFLOW')
    expect(updated.coaAccountId).toBe(exp.id)
  })
})
