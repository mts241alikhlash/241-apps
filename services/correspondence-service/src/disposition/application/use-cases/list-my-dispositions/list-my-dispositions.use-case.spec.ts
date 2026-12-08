import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { ListMyDispositionsUseCase } from './list-my-dispositions.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'

const SAMPLE_ITEM: LetterDispositionWithLetterRecord = {
  id: '77777777-7777-4777-8777-777777777777',
  incomingLetterId: '66666666-6666-4666-8666-666666666666',
  assigneeUserId: ASSIGNEE_ID,
  assigneeNameSnapshot: 'Ahmad',
  assigneePositionSnapshot: 'Guru',
  instruction: 'Hadiri rapat',
  dueDate: NOW,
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
    senderName: 'Dinas Pendidikan',
    subject: 'Undangan Rapat',
    urgency: 'NORMAL',
    summary: null,
    fileStorageKey: null,
    fileOriginalName: null,
    fileMimeType: null,
    fileSizeBytes: null,
  },
}

describe('ListMyDispositionsUseCase', () => {
  it('queries assignee dispositions with normalized search and computes pagination metadata', async () => {
    const findPageByAssignee = vi.fn().mockResolvedValue({
      data: [SAMPLE_ITEM],
      total: 25,
      page: 2,
      limit: 10,
    })

    const useCase = new ListMyDispositionsUseCase({
      findPageByAssignee,
    } as unknown as ILetterDispositionRepository)

    const result = await useCase.execute({
      assigneeUserId: ASSIGNEE_ID,
      page: 2,
      limit: 10,
      status: 'PENDING',
      search: '   rapat   ',
    })

    expect(findPageByAssignee).toHaveBeenCalledWith(ASSIGNEE_ID, {
      page: 2,
      limit: 10,
      status: 'PENDING',
      search: 'rapat',
    })
    expect(result.data).toEqual([SAMPLE_ITEM])
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    })
  })
})
