import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { DownloadMyDispositionFileUseCase } from '../../application/use-cases/download-my-disposition-file/download-my-disposition-file.use-case.js'
import type { GetMyDispositionUseCase } from '../../application/use-cases/get-my-disposition/get-my-disposition.use-case.js'
import type { ListMyDispositionsUseCase } from '../../application/use-cases/list-my-dispositions/list-my-dispositions.use-case.js'
import type { UpdateMyDispositionUseCase } from '../../application/use-cases/update-my-disposition/update-my-disposition.use-case.js'
import type { LetterDispositionWithLetterRecord } from '../../domain/entities/letter-disposition.entity.js'
import { MyDispositionController } from './my-disposition.controller.js'

const STAFF = { id: '22222222-2222-4222-8222-222222222222' }
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_WITH_LETTER: LetterDispositionWithLetterRecord = {
  id: DISPOSITION_ID,
  incomingLetterId: LETTER_ID,
  assigneeUserId: STAFF.id,
  assigneeNameSnapshot: 'Staf A',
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
    id: LETTER_ID,
    agendaYear: 2026,
    agendaNumber: 1,
    originLetterNumber: '001/EXT/2026',
    letterDate: NOW,
    receivedDate: NOW,
    senderName: 'Dinas Pendidikan',
    subject: 'Undangan Rapat',
    urgency: 'NORMAL',
    summary: 'Mohon hadir',
    fileStorageKey: 'correspondence/incoming/file-1.pdf',
    fileOriginalName: 'undangan.pdf',
    fileMimeType: 'application/pdf',
    fileSizeBytes: 120,
  },
}

describe('MyDispositionController', () => {
  it('handles list, detail, status update, and incoming-file streaming with security headers', async () => {
    const fileStream = Readable.from(['pdf'])
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_WITH_LETTER],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const getExecute = vi.fn().mockResolvedValue(SAMPLE_WITH_LETTER)
    const updateExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_WITH_LETTER,
      status: 'DONE' as const,
      completedAt: NOW,
      updatedById: STAFF.id,
    })
    const downloadExecute = vi.fn().mockResolvedValue({
      stream: fileStream,
      contentType: 'application/pdf',
      contentLength: 3,
      originalName: 'scan"\r\n/surat.pdf',
    })

    const controller = new MyDispositionController(
      { execute: listExecute } as unknown as ListMyDispositionsUseCase,
      { execute: getExecute } as unknown as GetMyDispositionUseCase,
      { execute: updateExecute } as unknown as UpdateMyDispositionUseCase,
      {
        execute: downloadExecute,
      } as unknown as DownloadMyDispositionFileUseCase,
    )

    const listed = await controller.list(STAFF, { page: 1, limit: 10 })
    expect(listed.data).toHaveLength(1)
    expect(listed.data[0]).not.toHaveProperty('deletedAt')
    expect(listed.data[0].incomingLetter.subject).toBe('Undangan Rapat')
    expect(listExecute).toHaveBeenCalledWith(
      expect.objectContaining({ assigneeUserId: STAFF.id }),
    )

    const got = await controller.findOne(STAFF, DISPOSITION_ID)
    expect(got.id).toBe(DISPOSITION_ID)
    expect(got).not.toHaveProperty('deletedAt')
    expect(getExecute).toHaveBeenCalledWith(DISPOSITION_ID, STAFF.id)

    const updated = await controller.update(STAFF, DISPOSITION_ID, {
      status: 'DONE',
      completionNote: 'Selesai',
    })
    expect(updated.status).toBe('DONE')
    expect(updated).not.toHaveProperty('deletedAt')
    expect(updateExecute).toHaveBeenCalledWith({
      id: DISPOSITION_ID,
      actorId: STAFF.id,
      status: 'DONE',
      completionNote: 'Selesai',
    })

    const setHeaders = vi.fn()
    const res = { set: setHeaders } as unknown as Response
    const downloaded = await controller.downloadIncomingFile(
      STAFF,
      DISPOSITION_ID,
      res,
    )
    expect(downloaded).toBeInstanceOf(StreamableFile)
    expect(downloadExecute).toHaveBeenCalledWith(DISPOSITION_ID, STAFF.id)
    expect(setHeaders).toHaveBeenCalledWith({
      'Content-Type': 'application/pdf',
      'Content-Length': '3',
      'Content-Disposition': 'attachment; filename="surat.pdf"',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })
})
