import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { UpdateIncomingLetterUseCase } from './update-incoming-letter.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

const EXISTING: IncomingLetterRecord = {
  id: LETTER_ID,
  agendaYear: 2026,
  agendaNumber: 3,
  originLetterNumber: '001/EXT/2026',
  letterDate: new Date('2026-12-01T00:00:00.000Z'),
  receivedDate: new Date('2026-12-02T00:00:00.000Z'),
  senderName: 'Dinas Pendidikan',
  subject: 'Undangan',
  urgency: 'NORMAL',
  summary: null,
  fileStorageKey: null,
  fileOriginalName: null,
  fileMimeType: null,
  fileSizeBytes: null,
  createdById: ACTOR_ID,
  updatedById: ACTOR_ID,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  dispositions: [],
}

describe('UpdateIncomingLetterUseCase', () => {
  it('updates defined normalized fields within same agendaYear and records audit', async () => {
    const update = vi.fn().mockImplementation((_id, data) =>
      Promise.resolve({
        ...EXISTING,
        ...data,
      }),
    )
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new UpdateIncomingLetterUseCase(
      {
        findById: vi.fn().mockResolvedValue(EXISTING),
        update,
      } as unknown as IIncomingLetterRepository,
      schoolTime,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    const updated = await useCase.execute({
      id: LETTER_ID,
      actorId: ACTOR_ID,
      subject: '  Undangan Rapat Kepala Madrasah  ',
      receivedDate: '2026-12-05',
      urgency: 'IMPORTANT',
      summary: '   ',
    })

    expect(updated.subject).toBe('Undangan Rapat Kepala Madrasah')
    expect(updated.urgency).toBe('IMPORTANT')
    expect(updated.summary).toBeNull()
    expect(update).toHaveBeenCalledWith(LETTER_ID, {
      subject: 'Undangan Rapat Kepala Madrasah',
      receivedDate: new Date('2026-12-05T00:00:00.000Z'),
      urgency: 'IMPORTANT',
      summary: null,
      updatedById: ACTOR_ID,
    })
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-incoming.update',
        resource: 'incoming_letter',
        resourceId: LETTER_ID,
      }),
    )
  })

  it('throws 404 when missing, 409 on cross-year receivedDate edit, and 400 on blank text', async () => {
    const update = vi.fn()
    const useCase = new UpdateIncomingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValue(EXISTING),
        update,
      } as unknown as IIncomingLetterRepository,
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        subject: 'Baru',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        receivedDate: '2025-12-31T16:59:59.000Z',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        senderName: '   ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    expect(update).not.toHaveBeenCalled()
  })
})
