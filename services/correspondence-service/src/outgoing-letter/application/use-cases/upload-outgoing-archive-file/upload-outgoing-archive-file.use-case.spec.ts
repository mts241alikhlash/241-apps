import { BadRequestException, ConflictException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { UploadOutgoingArchiveFileUseCase } from './upload-outgoing-archive-file.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const LETTER_ID = '55555555-5555-4555-8555-555555555555'
const PDF_BYTES = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])

describe('UploadOutgoingArchiveFileUseCase', () => {
  it('uploads PDF archive on ISSUED letter, deletes old key best-effort, and logs audit', async () => {
    const uploadFile = vi.fn().mockResolvedValue('uploaded')
    const deleteFile = vi.fn().mockResolvedValue(undefined)
    const setArchiveFile = vi.fn().mockImplementation((_id, file) =>
      Promise.resolve({
        id: LETTER_ID,
        status: 'ISSUED',
        archiveFileStorageKey: file.storageKey,
        archiveFileOriginalName: file.originalName,
        archiveFileMimeType: file.mimeType,
        archiveFileSizeBytes: file.sizeBytes,
      } as OutgoingLetterRecord),
    )
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UploadOutgoingArchiveFileUseCase(
      {
        findById: vi.fn().mockResolvedValue({
          id: LETTER_ID,
          status: 'ISSUED',
          archiveFileStorageKey: `correspondence/outgoing/${LETTER_ID}-old.pdf`,
        }),
        setArchiveFile,
      } as unknown as IOutgoingLetterRepository,
      { uploadFile, deleteFile } as unknown as StorageService,
      audit,
    )

    const updated = await useCase.execute({
      id: LETTER_ID,
      actorId: ACTOR_ID,
      file: {
        buffer: PDF_BYTES,
        size: PDF_BYTES.length,
        originalName: 'scan-ttd.pdf',
      },
    })

    expect(updated.archiveFileStorageKey).toMatch(
      new RegExp(`^correspondence/outgoing/${LETTER_ID}-.+\\.pdf$`),
    )
    expect(uploadFile).toHaveBeenCalledWith(
      PDF_BYTES,
      updated.archiveFileStorageKey,
      'application/pdf',
    )
    expect(deleteFile).toHaveBeenCalledWith(
      `correspondence/outgoing/${LETTER_ID}-old.pdf`,
    )
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-letters.archive-upload',
        resourceId: LETTER_ID,
      }),
    )
  })

  it('rejects VOID letter with 409, invalid magic bytes with 400, and rolls back S3 on DB failure', async () => {
    const uploadFile = vi.fn().mockResolvedValue('uploaded')
    const deleteFile = vi.fn().mockResolvedValue(undefined)

    const useCase = new UploadOutgoingArchiveFileUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce({
            id: LETTER_ID,
            status: 'VOID',
          })
          .mockResolvedValueOnce({
            id: LETTER_ID,
            status: 'DRAFT',
            archiveFileStorageKey: null,
          }),
        setArchiveFile: vi.fn().mockRejectedValue(new Error('db down')),
      } as unknown as IOutgoingLetterRepository,
      { uploadFile, deleteFile } as unknown as StorageService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: LETTER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('not-a-pdf'),
          size: 9,
          originalName: 'evil.exe',
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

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
    ).rejects.toBeInstanceOf(ConflictException)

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
    ).rejects.toThrow('db down')

    expect(deleteFile).toHaveBeenCalledTimes(1)
  })
})
