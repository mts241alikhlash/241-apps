import { ConfigService } from '@nestjs/config'
import type { IBillRepository } from '../../../domain/repositories/bill.repository.js'
import { ListBillsUseCase } from './list-bills.use-case.js'

describe('ListBillsUseCase', () => {
  it('forwards filters, defaults pagination/sorting, and computes todayWib when overdueOnly is true', async () => {
    const expected = {
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    }
    const bills = {
      findPaginated: vi.fn().mockResolvedValue(expected),
    } as unknown as IBillRepository

    const useCase = new ListBillsUseCase(
      bills,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )
    const result = await useCase.execute({ overdueOnly: true, search: 'Ahmad' })

    expect(result).toEqual(expected)
    expect(bills.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 10,
        sortBy: 'issueDate',
        sortOrder: 'desc',
        overdueOnly: true,
        todayWib: expect.any(Date),
        search: 'Ahmad',
      }),
    )
  })
})
