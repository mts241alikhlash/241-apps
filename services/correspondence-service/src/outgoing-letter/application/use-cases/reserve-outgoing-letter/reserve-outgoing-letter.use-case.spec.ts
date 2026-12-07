import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { ReserveOutgoingLetterUseCase } from './reserve-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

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

describe('ReserveOutgoingLetterUseCase', () => {
  it('reserves a numbered RESERVED_ONLY letter atomically and writes audit log', async () => {
    const reserveInTransaction = vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 'reserved-1',
        ...input,
        templateId: null,
        status: 'RESERVED',
        sequenceNumber: 12,
        letterNumber: '012/PPI-MTs/STug/XI/2026',
        createdAt: NOW,
        updatedAt: NOW,
      }),
    )
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new ReserveOutgoingLetterUseCase(
      { reserveInTransaction } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      {
        findDefault: vi.fn().mockResolvedValue(null),
      } as unknown as ICorrespondenceSettingRepository,
      schoolTime,
      audit,
    )

    const reserved = await useCase.execute({
      actorId: ACTOR_ID,
      categoryId: CATEGORY_ID,
      letterDate: '2026-11-11',
    })

    expect(reserved.status).toBe('RESERVED')
    expect(reserved.mode).toBe('RESERVED_ONLY')
    expect(reserved.subject).toBe('')
    expect(reserveInTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryId: CATEGORY_ID,
        mode: 'RESERVED_ONLY',
        letterYear: 2026,
        city: 'Bandung',
      }),
    )
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-letters.reserve',
        resourceId: 'reserved-1',
      }),
    )
  })

  it('rejects missing or inactive categories', async () => {
    const useCaseMissing = new ReserveOutgoingLetterUseCase(
      { reserveInTransaction: vi.fn() } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as ILetterCategoryRepository,
      { findDefault: vi.fn() } as unknown as ICorrespondenceSettingRepository,
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )
    await expect(
      useCaseMissing.execute({ actorId: ACTOR_ID, categoryId: CATEGORY_ID }),
    ).rejects.toBeInstanceOf(NotFoundException)

    const useCaseInactive = new ReserveOutgoingLetterUseCase(
      { reserveInTransaction: vi.fn() } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue({ ...CATEGORY, isActive: false }),
      } as unknown as ILetterCategoryRepository,
      { findDefault: vi.fn() } as unknown as ICorrespondenceSettingRepository,
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )
    await expect(
      useCaseInactive.execute({ actorId: ACTOR_ID, categoryId: CATEGORY_ID }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
