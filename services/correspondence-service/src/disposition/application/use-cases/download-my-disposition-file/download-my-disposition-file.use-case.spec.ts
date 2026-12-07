import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { DownloadMyDispositionFileUseCase } from './download-my-disposition-file.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const STAFF_A_ID = '22222222-2222-4222-8222-222222222222'
const STAFF_B_ID = '33333333-3333-4333-8333-333333333333'

function makeDisposition(
  assigneeUserId: string,
  fileStorageKey: string | null,
): LetterDispositionWithLetterRecord {
  return {
    id: DISPOSITION_ID,
    incomingLetterId: '66666666-6666-4666-8666-666666666666',
    assigneeUserId,
    assigneeNameSnapshot: 'Staf Penerima',
    assigneePositionSnapshot: 'Guru',
    instruction: 'Pelajari lampiran',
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
      senderName: 'Dinas Pendidikan',
      subject: 'Edaran',
      urgency: 'NORMAL',
      summary: null,
      fileStorageKey,
      fileOriginalName: fileStorageKey ? 'edaran.pdf' : null,
      fileMimeType: fileStorageKey ? 'application/pdf' : null,
      fileSizeBytes: fileStorageKey ? 1024 : null,
    },
  }
}

describe('DownloadMyDispositionFileUseCase', () => {
  it('streams the parent incoming letter file when disposition belongs to caller', async () => {
    const stream = Readable.from(['%PDF-1.4'])
    const getObjectStream = vi.fn().mockResolvedValue({
      stream,
      contentType: 'application/pdf',
      contentLength: 8,
    })

    const useCase = new DownloadMyDispositionFileUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValue(
            makeDisposition(STAFF_A_ID, 'correspondence/incoming/edaran.pdf'),
          ),
      } as unknown as ILetterDispositionRepository,
      { getObjectStream } as unknown as StorageService,
    )

    const result = await useCase.execute(DISPOSITION_ID, STAFF_A_ID)

    expect(getObjectStream).toHaveBeenCalledWith(
      'correspondence/incoming/edaran.pdf',
    )
    expect(result).toEqual({
      stream,
      contentType: 'application/pdf',
      contentLength: 8,
      originalName: 'edaran.pdf',
    })
  })

  it('throws 404 when Staff B attempts to download Staff A disposition file or when fileStorageKey is null', async () => {
    const getObjectStream = vi.fn()
    const useCase = new DownloadMyDispositionFileUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(
            makeDisposition(STAFF_A_ID, 'correspondence/incoming/edaran.pdf'),
          )
          .mockResolvedValueOnce(makeDisposition(STAFF_A_ID, null)),
      } as unknown as ILetterDispositionRepository,
      { getObjectStream } as unknown as StorageService,
    )

    await expect(
      useCase.execute(DISPOSITION_ID, STAFF_B_ID),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      useCase.execute(DISPOSITION_ID, STAFF_A_ID),
    ).rejects.toBeInstanceOf(NotFoundException)

    expect(getObjectStream).not.toHaveBeenCalled()
  })
})
