import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterCategoryWithSequenceRecord } from '../../../domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'
import { ListCategoriesUseCase } from './list-categories.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('ListCategoriesUseCase', () => {
  it('defaults year to current Asia/Jakarta year and passes includeInactive flag', async () => {
    const sample: LetterCategoryWithSequenceRecord = {
      id: 'cat-1',
      name: 'Tugas',
      code: 'STug',
      defaultLayout: 'FORMAL_LETTER',
      numberPattern: null,
      sequencePadding: 3,
      description: null,
      isActive: true,
      sortOrder: 1,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
      sequenceYear: 2026,
      lastNumber: 22,
    }
    const findAll = vi.fn().mockResolvedValue([sample])
    const repo = { findAll } as unknown as ILetterCategoryRepository
    const schoolTime = {
      yearMonth: vi.fn().mockReturnValue({ year: 2026, month: 12 }),
    } as unknown as SchoolTimeService

    const useCase = new ListCategoriesUseCase(repo, schoolTime)
    const defaultYearResult = await useCase.execute()

    expect(findAll).toHaveBeenCalledWith(2026, false)
    expect(defaultYearResult[0]?.lastNumber).toBe(22)

    await useCase.execute({ year: 2025, includeInactive: true })
    expect(findAll).toHaveBeenCalledWith(2025, true)
  })
})
