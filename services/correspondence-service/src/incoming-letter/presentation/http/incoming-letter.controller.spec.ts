import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { CreateIncomingLetterUseCase } from '../../application/use-cases/create-incoming-letter/create-incoming-letter.use-case.js'
import type { DeleteIncomingLetterUseCase } from '../../application/use-cases/delete-incoming-letter/delete-incoming-letter.use-case.js'
import type { DownloadIncomingFileUseCase } from '../../application/use-cases/download-incoming-file/download-incoming-file.use-case.js'
import type { GetIncomingLetterUseCase } from '../../application/use-cases/get-incoming-letter/get-incoming-letter.use-case.js'
import type { ListIncomingLettersUseCase } from '../../application/use-cases/list-incoming-letters/list-incoming-letters.use-case.js'
import type { UpdateIncomingLetterUseCase } from '../../application/use-cases/update-incoming-letter/update-incoming-letter.use-case.js'
import type { UploadIncomingFileUseCase } from '../../application/use-cases/upload-incoming-file/upload-incoming-file.use-case.js'
import type { IncomingLetterRecord } from '../../domain/entities/incoming-letter.entity.js'
import { IncomingLetterController } from './incoming-letter.controller.js'

const ACTOR = {
  id: '11111111-1111-4111-8111-111111111111',
}
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_LETTER: IncomingLetterRecord = {
  id: LETTER_ID,
  agendaYear: 2026,
  agendaNumber: 1,
  originLetterNumber: '001/EXT/2026',
  letterDate: NOW,
  receivedDate: NOW,
  senderName: 'Dinas Pendidikan',
  subject: 'Undangan Rapat',
  urgency: 'NORMAL',
  summary: 'Mohon dihadiri',
  fileStorageKey: 'correspondence/incoming/file-1.pdf',
  fileOriginalName: 'undangan.pdf',
  fileMimeType: 'application/pdf',
  fileSizeBytes: 120,
  createdById: ACTOR.id,
  updatedById: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  dispositions: [
    {
      id: DISPOSITION_ID,
      incomingLetterId: LETTER_ID,
      assigneeUserId: ACTOR.id,
      assigneeNameSnapshot: 'Ahmad',
      assigneePositionSnapshot: 'Wakamad',
      instruction: 'Hadiri rapat',
      dueDate: NOW,
      status: 'PENDING',
      completionNote: null,
      assignedById: ACTOR.id,
      updatedById: null,
      completedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    },
  ],
}

describe('IncomingLetterController', () => {
  it('handles list, detail, create, update, delete, file upload, and file download with security headers', async () => {
    const fileStream = Readable.from(['pdf'])
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_LETTER)
    const updateExecute = vi.fn().mockResolvedValue(SAMPLE_LETTER)
    const deleteExecute = vi.fn().mockResolvedValue(undefined)
    const uploadExecute = vi.fn().mockResolvedValue(SAMPLE_LETTER)

    const controller = new IncomingLetterController(
      {
        execute: vi.fn().mockResolvedValue({
          data: [SAMPLE_LETTER],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
      } as unknown as ListIncomingLettersUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as GetIncomingLetterUseCase,
      { execute: createExecute } as unknown as CreateIncomingLetterUseCase,
      { execute: updateExecute } as unknown as UpdateIncomingLetterUseCase,
      { execute: deleteExecute } as unknown as DeleteIncomingLetterUseCase,
      { execute: uploadExecute } as unknown as UploadIncomingFileUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          stream: fileStream,
          contentType: 'application/pdf',
          contentLength: 3,
          originalName: 'scan"\r\n/surat.pdf',
        }),
      } as unknown as DownloadIncomingFileUseCase,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data).toHaveLength(1)
    expect(listed.data[0]).not.toHaveProperty('deletedAt')
    expect(listed.data[0].dispositions[0]).not.toHaveProperty('deletedAt')

    const got = await controller.findOne(LETTER_ID)
    expect(got.id).toBe(LETTER_ID)
    expect(got).not.toHaveProperty('deletedAt')
    expect(got.dispositions).toHaveLength(1)

    const created = await controller.create(ACTOR, {
      originLetterNumber: '001/EXT/2026',
      letterDate: '2026-12-07',
      senderName: 'Dinas Pendidikan',
      subject: 'Undangan Rapat',
    })
    expect(created.agendaNumber).toBe(1)
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: ACTOR.id }),
    )

    const updated = await controller.update(ACTOR, LETTER_ID, {
      subject: 'Perihal Baru',
    })
    expect(updated.id).toBe(LETTER_ID)
    expect(updateExecute).toHaveBeenCalledWith(
      expect.objectContaining({ id: LETTER_ID, actorId: ACTOR.id }),
    )

    await expect(controller.remove(ACTOR, LETTER_ID)).resolves.toBeUndefined()
    expect(deleteExecute).toHaveBeenCalledWith(LETTER_ID, ACTOR.id)

    const uploaded = await controller.uploadFile(ACTOR, LETTER_ID, {
      buffer: Buffer.from('%PDF-1.4'),
      size: 8,
      originalname: 'undangan.pdf',
    } as Express.Multer.File)
    expect(uploaded.fileStorageKey).toBe(SAMPLE_LETTER.fileStorageKey)
    expect(uploadExecute).toHaveBeenCalledWith(
      expect.objectContaining({ id: LETTER_ID, actorId: ACTOR.id }),
    )

    const setHeaders = vi.fn()
    const res = { set: setHeaders } as unknown as Response
    const downloaded = await controller.downloadFile(LETTER_ID, res)
    expect(downloaded).toBeInstanceOf(StreamableFile)
    expect(setHeaders).toHaveBeenCalledWith({
      'Content-Type': 'application/pdf',
      'Content-Length': '3',
      'Content-Disposition': 'attachment; filename="surat.pdf"',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })
})
