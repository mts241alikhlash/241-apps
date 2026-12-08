import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { DeleteDispositionUseCase } from './delete-disposition.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

const SAMPLE_DISPOSITION: LetterDispositionWithLetterRecord = {
  id: DISPOSITION_ID,
  incomingLetterId: LETTER_ID,
  assigneeUserId: ASSIGNEE_ID,
  assigneeNameSnapshot: 'Ahmad',
  assigneePositionSnapshot: null,
  instruction: 'Tindak lanjuti',
  dueDate: null,
  status: 'PENDING',
  completionNote: null,
  assignedById: ACTOR_ID,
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
}

describe('DeleteDispositionUseCase', () => {
  it('soft-deletes an active disposition and writes an audit log entry', async () => {
    const softDelete = vi.fn().mockResolvedValue(undefined)
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new DeleteDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(SAMPLE_DISPOSITION),
        softDelete,
      } as unknown as ILetterDispositionRepository,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute(DISPOSITION_ID, ACTOR_ID),
    ).resolves.toBeUndefined()
    expect(softDelete).toHaveBeenCalledWith(DISPOSITION_ID, ACTOR_ID)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-dispositions.delete',
        resource: 'letter_disposition',
        resourceId: DISPOSITION_ID,
      }),
    )
  })

  it('throws NotFoundException when disposition does not exist', async () => {
    const useCase = new DeleteDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(null),
        softDelete: vi.fn(),
      } as unknown as ILetterDispositionRepository,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute(DISPOSITION_ID, ACTOR_ID),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
