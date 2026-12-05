import { NotFoundException } from '@nestjs/common'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'
import { ListTransactionCategoriesUseCase } from './list-transaction-categories.use-case.js'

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
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('ListTransactionCategoriesUseCase', () => {
  it('checks fund existence and lists categories with filters', async () => {
    const findAllByFund = vi.fn().mockResolvedValue([])
    const useCase = new ListTransactionCategoriesUseCase(
      { findAllByFund } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn((id: string) =>
          Promise.resolve(id === FUND.id ? FUND : null),
        ),
      } as unknown as IFundRepository,
    )

    await expect(useCase.execute({ fundId: 'missing' })).rejects.toThrow(
      NotFoundException,
    )

    await useCase.execute({ fundId: FUND.id, direction: 'INFLOW' })
    expect(findAllByFund).toHaveBeenCalledWith(FUND.id, {
      direction: 'INFLOW',
      scope: undefined,
      isActive: undefined,
    })
  })
})
