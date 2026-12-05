import type { CreateTransactionCategoryUseCase } from '../../application/use-cases/create-transaction-category/create-transaction-category.use-case.js'
import type { ListTransactionCategoriesUseCase } from '../../application/use-cases/list-transaction-categories/list-transaction-categories.use-case.js'
import type { SetTransactionCategoryStatusUseCase } from '../../application/use-cases/set-transaction-category-status/set-transaction-category-status.use-case.js'
import type { UpdateTransactionCategoryUseCase } from '../../application/use-cases/update-transaction-category/update-transaction-category.use-case.js'
import type { TransactionCategory } from '../../domain/entities/transaction-category.entity.js'
import { TransactionCategoryController } from './transaction-category.controller.js'

const SAMPLE_CATEGORY: TransactionCategory = {
  id: 'cat-1',
  fundId: 'fund-spp',
  code: 'UANG_SPP',
  name: 'Uang SPP',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: 'coa-4101',
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('TransactionCategoryController', () => {
  it('maps categories to response DTOs without deletedAt', async () => {
    const controller = new TransactionCategoryController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_CATEGORY]),
      } as unknown as ListTransactionCategoriesUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CATEGORY),
      } as unknown as CreateTransactionCategoryUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CATEGORY),
      } as unknown as UpdateTransactionCategoryUseCase,
      {
        execute: vi
          .fn()
          .mockResolvedValue({ ...SAMPLE_CATEGORY, isActive: false }),
      } as unknown as SetTransactionCategoryStatusUseCase,
    )

    const listed = await controller.list('fund-spp', {})
    expect(listed).toHaveLength(1)
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0].createdAt).toBe('2026-12-01T00:00:00.000Z')
  })
})
