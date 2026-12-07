import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { UpdateDispositionUseCase } from './update-disposition.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'
const MANAGER_ID = '99999999-9999-4999-8999-999999999999'

function makeDisposition(
  overrides?: Partial<LetterDispositionWithLetterRecord>,
): LetterDispositionWithLetterRecord {
  return {
    id: DISPOSITION_ID,
    incomingLetterId: LETTER_ID,
    assigneeUserId: ASSIGNEE_ID,
    assigneeNameSnapshot: 'Ahmad Fauzi',
    assigneePositionSnapshot: 'Guru',
    instruction: 'Hadiri rapat',
    dueDate: null,
    status: 'PENDING',
    completionNote: null,
    assignedById: MANAGER_ID,
    updatedById: null,
    completedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    incomingLetter: {
      id: LETTER_ID,
      agendaYear: 2026,
      agendaNumber: 1,
      originLetterNumber: '001/EXT/2026',
      letterDate: NOW,
      receivedDate: NOW,
      senderName: 'Dinas',
      subject: 'Undangan',
      urgency: 'NORMAL',
      summary: null,
      fileStorageKey: null,
      fileOriginalName: null,
      fileMimeType: null,
      fileSizeBytes: null,
    },
    ...overrides,
  }
}

describe('UpdateDispositionUseCase', () => {
  it('preserves assigneeUserId, records manager updatedById, sets completedAt on DONE, and resets completedAt to null on reopen', async () => {
    const existingPending = makeDisposition({
      status: 'PENDING',
      completedAt: null,
    })
    const existingDone = makeDisposition({ status: 'DONE', completedAt: NOW })

    const findById = vi
      .fn()
      .mockResolvedValueOnce(existingPending)
      .mockResolvedValueOnce(existingDone)
      .mockResolvedValueOnce(existingDone)
    const updateRepo = vi
      .fn()
      .mockResolvedValueOnce(
        makeDisposition({
          status: 'DONE',
          completedAt: NOW,
          updatedById: MANAGER_ID,
          completionNote: 'Dilaporkan via WA',
        }),
      )
      .mockResolvedValueOnce(
        makeDisposition({
          status: 'IN_PROGRESS',
          completedAt: null,
          updatedById: MANAGER_ID,
        }),
      )
      .mockResolvedValueOnce(
        makeDisposition({
          status: 'PENDING',
          completedAt: null,
          updatedById: MANAGER_ID,
        }),
      )
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new UpdateDispositionUseCase(
      {
        findById,
        update: updateRepo,
      } as unknown as ILetterDispositionRepository,
      { today: vi.fn((d: Date) => d) } as unknown as SchoolTimeService,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    const doneResult = await useCase.execute({
      id: DISPOSITION_ID,
      actorId: MANAGER_ID,
      status: 'DONE',
      completionNote: '  Dilaporkan via WA  ',
    })

    expect(doneResult.assigneeUserId).toBe(ASSIGNEE_ID)
    expect(doneResult.updatedById).toBe(MANAGER_ID)
    expect(updateRepo).toHaveBeenNthCalledWith(
      1,
      DISPOSITION_ID,
      expect.objectContaining({
        status: 'DONE',
        completionNote: 'Dilaporkan via WA',
        completedAt: expect.any(Date),
        updatedById: MANAGER_ID,
      }),
    )
    expect(updateRepo.mock.calls[0]?.[1]).not.toHaveProperty('assigneeUserId')

    await useCase.execute({
      id: DISPOSITION_ID,
      actorId: MANAGER_ID,
      status: 'IN_PROGRESS',
    })
    expect(updateRepo).toHaveBeenNthCalledWith(
      2,
      DISPOSITION_ID,
      expect.objectContaining({
        status: 'IN_PROGRESS',
        completedAt: null,
        updatedById: MANAGER_ID,
      }),
    )

    await useCase.execute({
      id: DISPOSITION_ID,
      actorId: MANAGER_ID,
      status: 'PENDING',
    })
    expect(updateRepo).toHaveBeenNthCalledWith(
      3,
      DISPOSITION_ID,
      expect.objectContaining({
        status: 'PENDING',
        completedAt: null,
        updatedById: MANAGER_ID,
      }),
    )

    expect(auditExecute).toHaveBeenCalledTimes(3)
    expect(auditExecute).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        userId: MANAGER_ID,
        action: 'correspondence-dispositions.update',
        resource: 'letter_disposition',
        resourceId: DISPOSITION_ID,
      }),
    )
  })

  it('throws 404 when disposition does not exist and 400 when instruction is blank', async () => {
    const findById = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(makeDisposition())

    const useCase = new UpdateDispositionUseCase(
      { findById, update: vi.fn() } as unknown as ILetterDispositionRepository,
      { today: vi.fn() } as unknown as SchoolTimeService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: DISPOSITION_ID,
        actorId: MANAGER_ID,
        status: 'DONE',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      useCase.execute({
        id: DISPOSITION_ID,
        actorId: MANAGER_ID,
        instruction: '   ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
