import { ConflictException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'
import { SetCategorySequenceUseCase } from './set-category-sequence.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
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

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

describe('SetCategorySequenceUseCase', () => {
  it('succeeds when lastNumber is greater than or equal to maxUsedSequence', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
      findMaxUsedSequence: vi.fn().mockResolvedValue(22),
      setSequenceOffset: vi
        .fn()
        .mockImplementation((_id, _year, lastNumber: number) =>
          Promise.resolve(lastNumber),
        ),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new SetCategorySequenceUseCase(repo, schoolTime, audit)

    const exact = await useCase.execute({
      categoryId: CATEGORY_ID,
      actorId: ACTOR_ID,
      year: 2026,
      lastNumber: 22,
    })
    expect(exact).toEqual({
      categoryId: CATEGORY_ID,
      year: 2026,
      lastNumber: 22,
    })

    const higher = await useCase.execute({
      categoryId: CATEGORY_ID,
      actorId: ACTOR_ID,
      year: 2026,
      lastNumber: 30,
    })
    expect(higher).toEqual({
      categoryId: CATEGORY_ID,
      year: 2026,
      lastNumber: 30,
    })
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-categories.set-sequence',
        resource: 'letter_sequence_counter',
        resourceId: CATEGORY_ID,
      }),
    )
  })

  it('throws 409 ConflictException when lastNumber is below maxUsedSequence', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
      findMaxUsedSequence: vi.fn().mockResolvedValue(22),
      setSequenceOffset: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new SetCategorySequenceUseCase(repo, schoolTime, audit)

    await expect(
      useCase.execute({
        categoryId: CATEGORY_ID,
        actorId: ACTOR_ID,
        year: 2026,
        lastNumber: 10,
      }),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(repo.setSequenceOffset).not.toHaveBeenCalled()
  })

  it('throws 404 NotFoundException when category does not exist or is deleted', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
      findMaxUsedSequence: vi.fn(),
      setSequenceOffset: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new SetCategorySequenceUseCase(repo, schoolTime, audit)

    await expect(
      useCase.execute({
        categoryId: CATEGORY_ID,
        actorId: ACTOR_ID,
        lastNumber: 5,
      }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
