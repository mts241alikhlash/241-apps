import {
  BadRequestException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { UploadIncomingFileUseCase } from './upload-incoming-file.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const PDF_BYTES = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
const WEBP_BYTES = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
])

describe('UploadIncomingFileUseCase', () => {
  it.each([
    { label: 'PDF', bytes: PDF_BYTES, ext: 'pdf', mime: 'application/pdf' },
    { label: 'PNG', bytes: PNG_BYTES, ext: 'png', mime: 'image/png' },
    { label: 'JPEG', bytes: JPEG_BYTES, ext: 'jpg', mime: 'image/jpeg' },
    { label: 'WEBP', bytes: WEBP_BYTES, ext: 'webp', mime: 'image/webp' },
  ])(
    'accepts $label by magic bytes, stores under correspondence/incoming/<uuid>.$ext, prunes previous scan, and audits',
    async ({ bytes, ext, mime }) => {
      const uploadFile = vi.fn().mockResolvedValue('uploaded')
      const deleteFile = vi.fn().mockResolvedValue(undefined)
      const setFile = vi.fn().mockImplementation((_id, file) =>
        Promise.resolve({
          letter: {
            id: LETTER_ID,
            fileStorageKey: file.storageKey,
            fileOriginalName: file.originalName,
            fileMimeType: file.mimeType,
            fileSizeBytes: file.sizeBytes,
          } as IncomingLetterRecord,
          previousStorageKey: 'correspondence/incoming/old-scan.pdf',
        }),
      )
      const auditExecute = vi.fn().mockResolvedValue(undefined)

      const useCase = new UploadIncomingFileUseCase(
        {
          findById: vi.fn().mockResolvedValue({
            id: LETTER_ID,
            fileStorageKey: 'correspondence/incoming/old-scan.pdf',
          }),
          setFile,
        } as unknown as IIncomingLetterRepository,
        { uploadFile, deleteFile } as unknown as StorageService,
        { execute: auditExecute } as unknown as CreateAuditLogUseCase,
      )

      const updated = await useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: bytes,
          size: bytes.length,
          originalName: `scan.${ext}`,
        },
      })

      expect(updated.fileStorageKey).toMatch(
        new RegExp(`^correspondence/incoming/[0-9a-f-]{36}\\.${ext}$`),
      )
      expect(uploadFile).toHaveBeenCalledWith(
        bytes,
        updated.fileStorageKey,
        mime,
      )
      expect(deleteFile).toHaveBeenCalledWith(
        'correspondence/incoming/old-scan.pdf',
      )
      expect(auditExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: ACTOR_ID,
          action: 'correspondence-incoming.file-upload',
          resource: 'incoming_letter',
          resourceId: LETTER_ID,
        }),
      )
    },
  )

  it('rejects disguised HTML/script with 400, oversized files with 413, missing letter with 404, and rolls back S3 on DB failure', async () => {
    const uploadFile = vi.fn().mockResolvedValue('uploaded')
    const deleteFile = vi.fn().mockResolvedValue(undefined)
    const findById = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: LETTER_ID, fileStorageKey: null })

    const useCase = new UploadIncomingFileUseCase(
      {
        findById,
        setFile: vi.fn().mockRejectedValue(new Error('db write failed')),
      } as unknown as IIncomingLetterRepository,
      { uploadFile, deleteFile } as unknown as StorageService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('<html><script>alert(1)</script></html>'),
          size: 38,
          originalName: 'disguised.pdf',
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PDF_BYTES,
          size: MAX_UPLOAD_BYTES + 1,
          originalName: 'huge.pdf',
        },
      }),
    ).rejects.toBeInstanceOf(PayloadTooLargeException)

    expect(uploadFile).not.toHaveBeenCalled()

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PDF_BYTES,
          size: PDF_BYTES.length,
          originalName: 'scan.pdf',
        },
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    expect(uploadFile).not.toHaveBeenCalled()

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PDF_BYTES,
          size: PDF_BYTES.length,
          originalName: 'scan.pdf',
        },
      }),
    ).rejects.toThrow('db write failed')

    expect(deleteFile).toHaveBeenCalledTimes(1)
  })
})
