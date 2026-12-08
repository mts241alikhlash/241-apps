import { NotFoundException } from '@nestjs/common'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import type {
  CategorySequenceTx,
  ILetterCategoryRepository,
} from '../../../domain/repositories/letter-category.repository.js'
import { AllocateLetterSequenceUseCase } from './allocate-letter-sequence.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

const CATEGORY: LetterCategoryRecord = {
  id: CATEGORY_ID,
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
}

describe('AllocateLetterSequenceUseCase', () => {
  it('delegates atomic sequence allocation with transaction client', async () => {
    const tx = { $queryRaw: vi.fn() } as CategorySequenceTx
    const repo = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
      allocateNextSequence: vi.fn().mockResolvedValue(23),
    } as unknown as ILetterCategoryRepository
    const useCase = new AllocateLetterSequenceUseCase(repo)

    const next = await useCase.execute({
      categoryId: CATEGORY_ID,
      year: 2026,
      tx,
    })

    expect(next).toBe(23)
    expect(repo.allocateNextSequence).toHaveBeenCalledWith(
      tx,
      CATEGORY_ID,
      2026,
    )
  })

  it('throws 404 when category does not exist', async () => {
    const tx = { $queryRaw: vi.fn() } as CategorySequenceTx
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
      allocateNextSequence: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const useCase = new AllocateLetterSequenceUseCase(repo)

    await expect(
      useCase.execute({ categoryId: CATEGORY_ID, year: 2026, tx }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
