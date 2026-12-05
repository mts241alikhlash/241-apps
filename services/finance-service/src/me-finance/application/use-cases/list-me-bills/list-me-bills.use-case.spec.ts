import { ConfigService } from '@nestjs/config'
import type { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import { ListMeBillsUseCase } from './list-me-bills.use-case.js'

const STUDENT_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'

describe('ListMeBillsUseCase', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('strictly scopes findPaginated to payerUserId with default pagination and forwards optional filters', async () => {
    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    })
    const bills = { findPaginated } as unknown as IBillRepository

    const useCase = new ListMeBillsUseCase(
      bills,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    await useCase.execute({
      payerUserId: STUDENT_USER_ID,
      status: 'OPEN',
      academicYearId: 'ay-2026',
    })

    expect(findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'issueDate',
      sortOrder: 'desc',
      payerUserId: STUDENT_USER_ID,
      status: 'OPEN',
      overdueOnly: undefined,
      todayWib: undefined,
      academicYearId: 'ay-2026',
    })
  })

  it('computes todayWib in configured school time zone when overdueOnly is true', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T18:00:00.000Z'))

    const findPaginated = vi.fn().mockResolvedValue({
      data: [],
      meta: { total: 0, page: 2, limit: 5, totalPages: 0 },
    })
    const bills = { findPaginated } as unknown as IBillRepository

    const useCase = new ListMeBillsUseCase(
      bills,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    await useCase.execute({
      payerUserId: STUDENT_USER_ID,
      page: 2,
      limit: 5,
      sortBy: 'dueDate',
      sortOrder: 'asc',
      overdueOnly: true,
    })

    expect(findPaginated).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      sortBy: 'dueDate',
      sortOrder: 'asc',
      payerUserId: STUDENT_USER_ID,
      status: undefined,
      overdueOnly: true,
      todayWib: new Date('2026-12-05T00:00:00.000Z'),
      academicYearId: undefined,
    })
  })
})
