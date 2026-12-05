import type { IFundTransferRepository } from '../../../domain/repositories/fund-transfer.repository.js'
import { ListFundTransfersUseCase } from './list-fund-transfers.use-case.js'

describe('ListFundTransfersUseCase', () => {
  it('applies default pagination/sorting and forwards filters', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    })
    const useCase = new ListFundTransfersUseCase({
      findPaginated,
    } as unknown as IFundTransferRepository)

    await useCase.execute({})
    expect(findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      sortBy: 'transferDate',
      sortOrder: 'desc',
      fromDate: undefined,
      toDate: undefined,
      status: undefined,
      cashAccountId: undefined,
      fundId: undefined,
    })

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    await useCase.execute({
      page: 2,
      limit: 25,
      sortBy: 'amount',
      sortOrder: 'asc',
      fromDate,
      status: 'VOIDED',
      cashAccountId: 'cash-1',
      fundId: 'fund-2',
    })
    expect(findPaginated).toHaveBeenLastCalledWith({
      page: 2,
      limit: 25,
      sortBy: 'amount',
      sortOrder: 'asc',
      fromDate,
      toDate: undefined,
      status: 'VOIDED',
      cashAccountId: 'cash-1',
      fundId: 'fund-2',
    })
  })
})
