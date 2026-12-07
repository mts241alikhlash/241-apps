import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import type {
  CreateLetterCategoryRepoInput,
  ILetterCategoryRepository,
} from '../../../domain/repositories/letter-category.repository.js'
import { CreateCategoryUseCase } from './create-category.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function makeFakeRepo(
  initial: LetterCategoryRecord[] = [],
): ILetterCategoryRepository {
  const rows: LetterCategoryRecord[] = [...initial]

  return {
    findAll: vi.fn(),
    findById: vi.fn((id: string) =>
      Promise.resolve(rows.find((r) => r.id === id && !r.deletedAt) ?? null),
    ),
    findActiveByCode: vi.fn((code: string) =>
      Promise.resolve(
        rows.find((r) => r.code === code && !r.deletedAt) ?? null,
      ),
    ),
    create: vi.fn((input: CreateLetterCategoryRepoInput) => {
      const created: LetterCategoryRecord = {
        id: `cat-${rows.length + 1}`,
        ...input,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      }
      rows.push(created)
      return Promise.resolve(created)
    }),
    update: vi.fn(),
    softDelete: vi.fn(),
    allocateNextSequence: vi.fn(),
    setSequenceOffset: vi.fn(),
    findMaxUsedSequence: vi.fn(),
  }
}

describe('CreateCategoryUseCase', () => {
  it('rejects duplicate active category code with 409 ConflictException', async () => {
    const repo = makeFakeRepo([
      {
        id: 'cat-existing',
        name: 'Surat Tugas',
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
      },
    ])
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase
    const useCase = new CreateCategoryUseCase(repo, audit)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        name: 'Surat Tugas Duplikat',
        code: ' STug ',
      }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('allows reusing code from a soft-deleted category and writes audit', async () => {
    const repo = makeFakeRepo([
      {
        id: 'cat-deleted',
        name: 'Kategori Lama',
        code: 'STug',
        defaultLayout: 'FORMAL_LETTER',
        numberPattern: null,
        sequencePadding: 3,
        description: null,
        isActive: false,
        sortOrder: 1,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: NOW,
      },
    ])
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase
    const useCase = new CreateCategoryUseCase(repo, audit)

    const created = await useCase.execute({
      actorId: ACTOR_ID,
      name: '  Surat Tugas  ',
      code: ' STug ',
      description: '   ',
    })

    expect(created.name).toBe('Surat Tugas')
    expect(created.code).toBe('STug')
    expect(created.defaultLayout).toBe('FORMAL_LETTER')
    expect(created.sequencePadding).toBe(3)
    expect(created.description).toBeNull()
    expect(created.isActive).toBe(true)
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-categories.create',
        resource: 'letter_category',
        resourceId: created.id,
      }),
    )
  })

  it('rejects blank name or code with 400 BadRequestException', async () => {
    const repo = makeFakeRepo()
    const audit = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase
    const useCase = new CreateCategoryUseCase(repo, audit)

    await expect(
      useCase.execute({ actorId: ACTOR_ID, name: '   ', code: 'SKet' }),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      useCase.execute({ actorId: ACTOR_ID, name: 'Keterangan', code: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(NotFoundException).toBeDefined()
  })
})
