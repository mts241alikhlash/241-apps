import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CreateCategoryUseCase } from '../../application/use-cases/create-category/create-category.use-case.js'
import type { DeleteCategoryUseCase } from '../../application/use-cases/delete-category/delete-category.use-case.js'
import type { ListCategoriesUseCase } from '../../application/use-cases/list-categories/list-categories.use-case.js'
import type { SetCategorySequenceUseCase } from '../../application/use-cases/set-category-sequence/set-category-sequence.use-case.js'
import type { UpdateCategoryUseCase } from '../../application/use-cases/update-category/update-category.use-case.js'
import type {
  LetterCategoryRecord,
  LetterCategoryWithSequenceRecord,
} from '../../domain/entities/letter-category.entity.js'
import { CategoryController } from './category.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'kepalatu',
  sessionId: 'session-1',
  roles: ['HEAD_OF_ADMINISTRATION'],
}

const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_CATEGORY: LetterCategoryRecord = {
  id: CATEGORY_ID,
  name: 'Tugas',
  code: 'STug',
  defaultLayout: 'FORMAL_LETTER',
  numberPattern: null,
  sequencePadding: 3,
  description: 'Surat perintah tugas',
  isActive: true,
  sortOrder: 11,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const SAMPLE_LIST_ITEM: LetterCategoryWithSequenceRecord = {
  ...SAMPLE_CATEGORY,
  sequenceYear: 2026,
  lastNumber: 22,
}

describe('CategoryController', () => {
  it('lists with counter, mutates, sets sequence offset, and omits deletedAt', async () => {
    const controller = new CategoryController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_LIST_ITEM]),
      } as unknown as ListCategoriesUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CATEGORY),
      } as unknown as CreateCategoryUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CATEGORY),
      } as unknown as UpdateCategoryUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteCategoryUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          categoryId: CATEGORY_ID,
          year: 2026,
          lastNumber: 25,
        }),
      } as unknown as SetCategorySequenceUseCase,
    )

    const listed = await controller.list({ year: 2026, includeInactive: false })
    expect(listed).toHaveLength(1)
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0].lastNumber).toBe(22)
    expect(listed[0].sequenceYear).toBe(2026)

    const created = await controller.create(ACTOR, {
      name: 'Tugas',
      code: 'STug',
    })
    expect(created.id).toBe(CATEGORY_ID)
    expect(created).not.toHaveProperty('deletedAt')

    const updated = await controller.update(ACTOR, CATEGORY_ID, {
      name: 'Surat Tugas',
    })
    expect(updated.id).toBe(CATEGORY_ID)

    await expect(controller.remove(ACTOR, CATEGORY_ID)).resolves.toBeUndefined()

    const seq = await controller.setSequence(ACTOR, CATEGORY_ID, {
      year: 2026,
      lastNumber: 25,
    })
    expect(seq).toEqual({
      categoryId: CATEGORY_ID,
      year: 2026,
      lastNumber: 25,
    })
  })
})
