import { NotFoundException } from '@nestjs/common'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { GetMyDispositionUseCase } from './get-my-disposition.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const STAFF_A_ID = '22222222-2222-4222-8222-222222222222'
const STAFF_B_ID = '33333333-3333-4333-8333-333333333333'

const STAFF_B_DISPOSITION: LetterDispositionWithLetterRecord = {
  id: DISPOSITION_ID,
  incomingLetterId: '66666666-6666-4666-8666-666666666666',
  assigneeUserId: STAFF_B_ID,
  assigneeNameSnapshot: 'Staf B',
  assigneePositionSnapshot: 'Guru',
  instruction: 'Tindak lanjuti',
  dueDate: null,
  status: 'PENDING',
  completionNote: null,
  assignedById: '11111111-1111-4111-8111-111111111111',
  updatedById: null,
  completedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  incomingLetter: {
    id: '66666666-6666-4666-8666-666666666666',
    agendaYear: 2026,
    agendaNumber: 1,
    originLetterNumber: '001/EXT/2026',
    letterDate: NOW,
    receivedDate: NOW,
    senderName: 'Dinas',
    subject: 'Rahasia',
    urgency: 'NORMAL',
    summary: null,
    fileStorageKey: null,
    fileOriginalName: null,
    fileMimeType: null,
    fileSizeBytes: null,
  },
}

describe('GetMyDispositionUseCase', () => {
  it('returns disposition when assigneeUserId matches caller', async () => {
    const useCase = new GetMyDispositionUseCase({
      findById: vi.fn().mockResolvedValue(STAFF_B_DISPOSITION),
    } as unknown as ILetterDispositionRepository)

    await expect(useCase.execute(DISPOSITION_ID, STAFF_B_ID)).resolves.toEqual(
      STAFF_B_DISPOSITION,
    )
  })

  it('throws 404 NotFoundException when caller accesses another staff disposition or disposition does not exist', async () => {
    const useCase = new GetMyDispositionUseCase({
      findById: vi
        .fn()
        .mockResolvedValueOnce(STAFF_B_DISPOSITION)
        .mockResolvedValueOnce(null),
    } as unknown as ILetterDispositionRepository)

    await expect(
      useCase.execute(DISPOSITION_ID, STAFF_A_ID),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      useCase.execute(DISPOSITION_ID, STAFF_B_ID),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
