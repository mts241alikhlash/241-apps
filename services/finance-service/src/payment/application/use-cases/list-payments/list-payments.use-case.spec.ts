import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { ListPaymentsUseCase } from './list-payments.use-case.js'

describe('ListPaymentsUseCase', () => {
  it('applies default pagination/sorting and forwards filters to repository', async () => {
    const expected: PaginatedResponse<StudentPaymentRecord> = {
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    }
    const findPaginated = vi.fn().mockResolvedValue(expected)
    const useCase = new ListPaymentsUseCase({
      findPaginated,
    } as unknown as IPaymentRepository)

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')

    const result = await useCase.execute({
      payerUserId: 'user-1',
      fromDate,
      toDate,
      cashAccountId: 'cash-1',
      status: 'POSTED',
    })

    expect(result).toEqual(expected)
    expect(findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'paymentDate',
      sortOrder: 'desc',
      payerUserId: 'user-1',
      fromDate,
      toDate,
      cashAccountId: 'cash-1',
      status: 'POSTED',
    })
  })
})
