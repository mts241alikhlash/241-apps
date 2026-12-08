import { ConflictException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'
import { UpdateCategoryUseCase } from './update-category.use-case.js'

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

describe('UpdateCategoryUseCase', () => {
  it('throws 404 when category does not exist', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as ILetterCategoryRepository
    const audit = { execute: vi.fn() } as unknown as CreateAuditLogUseCase
    const useCase = new UpdateCategoryUseCase(repo, audit)

    await expect(
      useCase.execute({ id: CATEGORY_ID, actorId: ACTOR_ID, name: 'Baru' }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })

  it('rejects changing code to another active category code with 409', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(EXISTING),
      findActiveByCode: vi
        .fn()
        .mockResolvedValue({ ...EXISTING, id: 'other-id', code: 'SKet' }),
      update: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const audit = { execute: vi.fn() } as unknown as CreateAuditLogUseCase
    const useCase = new UpdateCategoryUseCase(repo, audit)

    await expect(
      useCase.execute({ id: CATEGORY_ID, actorId: ACTOR_ID, code: 'SKet' }),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(repo.update).not.toHaveBeenCalled()
  })

  it('allows keeping the same code and writes audit on update', async () => {
    const updated: LetterCategoryRecord = {
      ...EXISTING,
      name: 'Surat Tugas Baru',
    }
    const repo = {
      findById: vi.fn().mockResolvedValue(EXISTING),
      findActiveByCode: vi.fn().mockResolvedValue(EXISTING),
      update: vi.fn().mockResolvedValue(updated),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase
    const useCase = new UpdateCategoryUseCase(repo, audit)

    const result = await useCase.execute({
      id: CATEGORY_ID,
      actorId: ACTOR_ID,
      name: ' Surat Tugas Baru ',
      code: 'STug',
    })

    expect(result.name).toBe('Surat Tugas Baru')
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-categories.update',
        resourceId: CATEGORY_ID,
      }),
    )
  })
})
