import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'
import { DeleteCategoryUseCase } from './delete-category.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

const EXISTING: LetterCategoryRecord = {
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

describe('DeleteCategoryUseCase', () => {
  it('throws 404 when category is not found', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
      softDelete: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const audit = { execute: vi.fn() } as unknown as CreateAuditLogUseCase
    const useCase = new DeleteCategoryUseCase(repo, audit)

    await expect(useCase.execute(CATEGORY_ID, ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })

  it('soft-deletes active category and logs audit', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(EXISTING),
      softDelete: vi.fn().mockResolvedValue(undefined),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase
    const useCase = new DeleteCategoryUseCase(repo, audit)

    await useCase.execute(CATEGORY_ID, ACTOR_ID)

    expect(repo.softDelete).toHaveBeenCalledWith(CATEGORY_ID)
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-categories.delete',
        resourceId: CATEGORY_ID,
      }),
    )
  })
})
