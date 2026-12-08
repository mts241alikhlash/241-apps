import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type {
  LetterDispositionRecord,
  LetterDispositionWithLetterRecord,
} from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { UpdateMyDispositionUseCase } from './update-my-disposition.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const STAFF_A_ID = '22222222-2222-4222-8222-222222222222'
const STAFF_B_ID = '33333333-3333-4333-8333-333333333333'

const INCOMING_LETTER_SUMMARY = {
  id: LETTER_ID,
  agendaYear: 2026,
  agendaNumber: 1,
  originLetterNumber: '001/EXT/2026',
  letterDate: NOW,
  receivedDate: NOW,
  senderName: 'Dinas Pendidikan',
  subject: 'Undangan Rapat',
  urgency: 'NORMAL' as const,
  summary: null,
  fileStorageKey: null,
  fileOriginalName: null,
  fileMimeType: null,
  fileSizeBytes: null,
}

function makeStaffBDisposition(
  overrides?: Partial<LetterDispositionRecord>,
): LetterDispositionWithLetterRecord {
  return {
    id: DISPOSITION_ID,
    incomingLetterId: LETTER_ID,
    assigneeUserId: STAFF_B_ID,
    assigneeNameSnapshot: 'Staf B',
    assigneePositionSnapshot: 'Guru',
    instruction: 'Hadiri rapat',
    dueDate: null,
    status: 'PENDING',
    completionNote: null,
    assignedById: '11111111-1111-4111-8111-111111111111',
    updatedById: null,
    completedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
    incomingLetter: INCOMING_LETTER_SUMMARY,
  }
}

describe('UpdateMyDispositionUseCase', () => {
  it('throws 404 NotFoundException when Staff A tries to update Staff B disposition', async () => {
    const updateRepo = vi.fn()
    const useCase = new UpdateMyDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(makeStaffBDisposition()),
        update: updateRepo,
      } as unknown as ILetterDispositionRepository,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: DISPOSITION_ID,
        actorId: STAFF_A_ID,
        status: 'DONE',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(updateRepo).not.toHaveBeenCalled()
  })

  it('updates status and completionNote for owner, manages completedAt, sets updatedById, and writes audit log', async () => {
    const existingPending = makeStaffBDisposition({ status: 'PENDING' })
    const existingDone = makeStaffBDisposition({
      status: 'DONE',
      completedAt: NOW,
    })

    const updateRepo = vi
      .fn()
      .mockResolvedValueOnce({
        ...existingPending,
        status: 'DONE',
        completionNote: 'Sudah selesai dihadiri',
        completedAt: NOW,
        updatedById: STAFF_B_ID,
      })
      .mockResolvedValueOnce({
        ...existingDone,
        status: 'IN_PROGRESS',
        completedAt: null,
        updatedById: STAFF_B_ID,
      })
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new UpdateMyDispositionUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(existingPending)
          .mockResolvedValueOnce(existingDone),
        update: updateRepo,
      } as unknown as ILetterDispositionRepository,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    const completed = await useCase.execute({
      id: DISPOSITION_ID,
      actorId: STAFF_B_ID,
      status: 'DONE',
      completionNote: '  Sudah selesai dihadiri  ',
    })

    expect(completed.status).toBe('DONE')
    expect(completed.incomingLetter.id).toBe(LETTER_ID)
    expect(updateRepo).toHaveBeenNthCalledWith(1, DISPOSITION_ID, {
      status: 'DONE',
      completionNote: 'Sudah selesai dihadiri',
      completedAt: expect.any(Date),
      updatedById: STAFF_B_ID,
    })

    const reopened = await useCase.execute({
      id: DISPOSITION_ID,
      actorId: STAFF_B_ID,
      status: 'IN_PROGRESS',
    })
    expect(reopened.completedAt).toBeNull()
    expect(updateRepo).toHaveBeenNthCalledWith(2, DISPOSITION_ID, {
      status: 'IN_PROGRESS',
      completedAt: null,
      updatedById: STAFF_B_ID,
    })

    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: STAFF_B_ID,
        action: 'correspondence-dispositions.update-own',
        resource: 'letter_disposition',
        resourceId: DISPOSITION_ID,
      }),
    )
  })
})
