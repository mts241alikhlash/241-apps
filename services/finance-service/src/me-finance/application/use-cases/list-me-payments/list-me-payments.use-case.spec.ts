import type { IPaymentRepository } from '../../../../payment/domain/repositories/payment.repository.js'
import { ListMePaymentsUseCase } from './list-me-payments.use-case.js'

const STUDENT_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'

describe('ListMePaymentsUseCase', () => {
  it('strictly scopes findPaginated to payerUserId with default pagination', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    })
    const payments = { findPaginated } as unknown as IPaymentRepository

    const useCase = new ListMePaymentsUseCase(payments)
    await useCase.execute({ payerUserId: STUDENT_USER_ID })

    expect(findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'paymentDate',
      sortOrder: 'desc',
      payerUserId: STUDENT_USER_ID,
      fromDate: undefined,
      toDate: undefined,
      status: undefined,
    })
  })

  it('forwards date range, status, and sorting filters alongside payerUserId', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { total: 0, page: 2, limit: 25, totalPages: 0 },
    })
    const payments = { findPaginated } as unknown as IPaymentRepository
    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')

    const useCase = new ListMePaymentsUseCase(payments)
    await useCase.execute({
      payerUserId: STUDENT_USER_ID,
      page: 2,
      limit: 25,
      sortBy: 'totalAmount',
      sortOrder: 'asc',
      fromDate,
      toDate,
      status: 'POSTED',
    })

    expect(findPaginated).toHaveBeenCalledWith({
      page: 2,
      limit: 25,
      sortBy: 'totalAmount',
      sortOrder: 'asc',
      payerUserId: STUDENT_USER_ID,
      fromDate,
      toDate,
      status: 'POSTED',
    })
  })
})
