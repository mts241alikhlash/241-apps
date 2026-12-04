import { BadRequestException } from '@nestjs/common'
import type { IJournalRepository } from '../../../domain/repositories/journal.repository.js'
import { ListJournalsUseCase } from './list-journals.use-case.js'

describe('ListJournalsUseCase', () => {
  it('applies default pagination/sorting and passes all filters to repository', async () => {
    const expected = {
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    }
    const repo: IJournalRepository = {
      findPaginated: vi.fn().mockResolvedValue(expected),
      findById: vi.fn(),
    }
    const useCase = new ListJournalsUseCase(repo)

    const defaultResult = await useCase.execute({})
    expect(defaultResult).toEqual(expected)
    expect(repo.findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'entryDate',
      sortOrder: 'desc',
      fromDate: undefined,
      toDate: undefined,
      sourceType: undefined,
      status: undefined,
      fundId: undefined,
      accountId: undefined,
    })

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')
    await useCase.execute({
      page: 2,
      limit: 25,
      sortBy: 'entryNumber',
      sortOrder: 'asc',
      fromDate,
      toDate,
      sourceType: 'MANUAL_ADJUSTMENT',
      status: 'POSTED',
      fundId: 'fund-1',
      accountId: 'acc-1',
    })

    expect(repo.findPaginated).toHaveBeenLastCalledWith({
      page: 2,
      limit: 25,
      sortBy: 'entryNumber',
      sortOrder: 'asc',
      fromDate,
      toDate,
      sourceType: 'MANUAL_ADJUSTMENT',
      status: 'POSTED',
      fundId: 'fund-1',
      accountId: 'acc-1',
    })
  })

  it('rejects when fromDate is after toDate', async () => {
    const repo: IJournalRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
    }
    const useCase = new ListJournalsUseCase(repo)

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-31T00:00:00.000Z'),
        toDate: new Date('2026-12-01T00:00:00.000Z'),
      }),
    ).rejects.toThrow(BadRequestException)
    expect(repo.findPaginated).not.toHaveBeenCalled()
  })
})
