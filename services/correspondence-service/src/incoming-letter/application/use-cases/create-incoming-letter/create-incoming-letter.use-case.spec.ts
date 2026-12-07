import { BadRequestException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { CreateIncomingLetterUseCase } from './create-incoming-letter.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

describe('CreateIncomingLetterUseCase', () => {
  it('derives agendaYear from receivedDate in Asia/Jakarta across UTC boundaries and creates letter with zero dispositions', async () => {
    const createWithAgendaNumber = vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 'incoming-1',
        ...input,
        agendaNumber: 1,
        fileStorageKey: null,
        fileOriginalName: null,
        fileMimeType: null,
        fileSizeBytes: null,
        updatedById: input.createdById,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
        dispositions: [],
      } satisfies IncomingLetterRecord),
    )
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new CreateIncomingLetterUseCase(
      { createWithAgendaNumber } as unknown as IIncomingLetterRepository,
      schoolTime,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    const janWibBoundary = await useCase.execute({
      actorId: ACTOR_ID,
      originLetterNumber: '  421.3/012/DISDIK/2026  ',
      letterDate: '2025-12-30',
      receivedDate: '2025-12-31T17:00:00.000Z',
      senderName: '  Dinas Pendidikan  ',
      subject: '  Undangan Rapat Koordinasi  ',
      summary: '   ',
    })

    expect(janWibBoundary.agendaYear).toBe(2026)
    expect(janWibBoundary.agendaNumber).toBe(1)
    expect(janWibBoundary.receivedDate.toISOString()).toBe(
      '2026-01-01T00:00:00.000Z',
    )
    expect(janWibBoundary.letterDate.toISOString()).toBe(
      '2025-12-30T00:00:00.000Z',
    )
    expect(janWibBoundary.originLetterNumber).toBe('421.3/012/DISDIK/2026')
    expect(janWibBoundary.senderName).toBe('Dinas Pendidikan')
    expect(janWibBoundary.subject).toBe('Undangan Rapat Koordinasi')
    expect(janWibBoundary.urgency).toBe('NORMAL')
    expect(janWibBoundary.summary).toBeNull()
    expect(janWibBoundary.dispositions).toEqual([])
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-incoming.create',
        resource: 'incoming_letter',
        resourceId: 'incoming-1',
      }),
    )

    const decWibBoundary = await useCase.execute({
      actorId: ACTOR_ID,
      originLetterNumber: '099/KEMENAG/2025',
      letterDate: '2025-12-31',
      receivedDate: '2025-12-31T16:59:59.000Z',
      senderName: 'Kemenag Kab. Garut',
      subject: 'Edaran Akhir Tahun',
      urgency: 'URGENT',
      summary: 'Mohon ditindaklanjuti segera',
    })

    expect(decWibBoundary.agendaYear).toBe(2025)
    expect(decWibBoundary.receivedDate.toISOString()).toBe(
      '2025-12-31T00:00:00.000Z',
    )
    expect(decWibBoundary.urgency).toBe('URGENT')
    expect(decWibBoundary.summary).toBe('Mohon ditindaklanjuti segera')
  })

  it('rejects blank text fields and invalid dates with BadRequestException', async () => {
    const createWithAgendaNumber = vi.fn()
    const useCase = new CreateIncomingLetterUseCase(
      { createWithAgendaNumber } as unknown as IIncomingLetterRepository,
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        originLetterNumber: '   ',
        letterDate: '2026-12-07',
        senderName: 'Pengirim',
        subject: 'Perihal',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        originLetterNumber: '001/EXT',
        letterDate: 'not-a-date',
        senderName: 'Pengirim',
        subject: 'Perihal',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    expect(createWithAgendaNumber).not.toHaveBeenCalled()
  })
})
