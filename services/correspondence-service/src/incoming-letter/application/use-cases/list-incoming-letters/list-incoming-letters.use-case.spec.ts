import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { ListIncomingLettersUseCase } from './list-incoming-letters.use-case.js'

describe('ListIncomingLettersUseCase', () => {
  it('applies pagination defaults, forwards filters, and computes totalPages', async () => {
    const findPage = vi.fn().mockResolvedValue({
      data: [],
      total: 23,
      page: 2,
      limit: 10,
    })

    const useCase = new ListIncomingLettersUseCase({
      findPage,
    } as unknown as IIncomingLetterRepository)

    const result = await useCase.execute({
      page: 2,
      year: 2026,
      urgency: 'IMPORTANT',
      dispositionStatus: 'NONE',
      search: '  dinas  ',
    })

    expect(findPage).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      year: 2026,
      urgency: 'IMPORTANT',
      dispositionStatus: 'NONE',
      search: 'dinas',
      sortBy: 'receivedDate',
      sortOrder: 'desc',
    })
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 23,
      totalPages: 3,
    })
  })
})
