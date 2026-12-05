import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { ListCashTransactionsUseCase } from './list-cash-transactions.use-case.js'

describe('ListCashTransactionsUseCase', () => {
  it('applies default pagination/sorting and forwards explicit filters', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    })
    const useCase = new ListCashTransactionsUseCase({
      findPaginated,
    } as unknown as ICashTransactionRepository)

    await useCase.execute({})
    expect(findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      sortBy: 'transactionDate',
      sortOrder: 'desc',
      fromDate: undefined,
      toDate: undefined,
      direction: undefined,
      status: undefined,
      cashAccountId: undefined,
      fundId: undefined,
      categoryId: undefined,
      search: undefined,
    })

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    await useCase.execute({
      page: 2,
      limit: 10,
      sortBy: 'amount',
      sortOrder: 'asc',
      fromDate,
      direction: 'OUTFLOW',
      status: 'PENDING_APPROVAL',
      fundId: 'fund-1',
      search: 'listrik',
    })
    expect(findPaginated).toHaveBeenLastCalledWith({
      page: 2,
      limit: 10,
      sortBy: 'amount',
      sortOrder: 'asc',
      fromDate,
      toDate: undefined,
      direction: 'OUTFLOW',
      status: 'PENDING_APPROVAL',
      cashAccountId: undefined,
      fundId: 'fund-1',
      categoryId: undefined,
      search: 'listrik',
    })
  })
})
