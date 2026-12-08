import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import type { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { ListCashierDepositsUseCase } from './list-cashier-deposits.use-case.js'

describe('ListCashierDepositsUseCase', () => {
  it('applies default pagination and forwards status filter', async () => {
    const expected = {
      data: [] as CashierDepositRecord[],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    }
    const repo = {
      findPaginated: vi.fn().mockResolvedValue(expected),
    } as unknown as ICashierDepositRepository

    const studentLookup = {
      searchStudents: vi.fn().mockResolvedValue([]),
    } as unknown as IStudentLookupPort

    const useCase = new ListCashierDepositsUseCase(repo, studentLookup)
    const res = await useCase.execute({ status: 'SUBMITTED' })

    expect(res).toEqual(expected)
    expect(repo.findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      status: 'SUBMITTED',
      submittedBy: undefined,
      fromDate: undefined,
      toDate: undefined,
      search: undefined,
    })
  })
})
