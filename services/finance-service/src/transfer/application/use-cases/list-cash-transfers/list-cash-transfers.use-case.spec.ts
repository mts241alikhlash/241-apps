import type { ICashTransferRepository } from '../../../domain/repositories/cash-transfer.repository.js'
import { ListCashTransfersUseCase } from './list-cash-transfers.use-case.js'

describe('ListCashTransfersUseCase', () => {
  it('applies default pagination/sorting and forwards filters', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    })
    const useCase = new ListCashTransfersUseCase({
      findPaginated,
    } as unknown as ICashTransferRepository)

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

    const toDate = new Date('2026-12-31T00:00:00.000Z')
    await useCase.execute({
      page: 3,
      limit: 15,
      sortBy: 'documentNumber',
      sortOrder: 'asc',
      toDate,
      status: 'POSTED',
      cashAccountId: 'cash-1',
      fundId: 'fund-1',
    })
    expect(findPaginated).toHaveBeenLastCalledWith({
      page: 3,
      limit: 15,
      sortBy: 'documentNumber',
      sortOrder: 'asc',
      fromDate: undefined,
      toDate,
      status: 'POSTED',
      cashAccountId: 'cash-1',
      fundId: 'fund-1',
    })
  })
})
