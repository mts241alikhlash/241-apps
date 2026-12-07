import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { DownloadOutgoingArchiveFileUseCase } from './download-outgoing-archive-file.use-case.js'

describe('DownloadOutgoingArchiveFileUseCase', () => {
  it('streams uploaded archive file and throws 404 when letter or archive file is missing', async () => {
    const stream = Readable.from(['pdf'])
    const getObjectStream = vi.fn().mockResolvedValue({
      stream,
      contentType: 'application/pdf',
      contentLength: 3,
    })

    const useCase = new DownloadOutgoingArchiveFileUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce({
            id: 'l-1',
            archiveFileStorageKey: 'correspondence/outgoing/l-1.pdf',
            archiveFileOriginalName: 'surat.pdf',
            archiveFileMimeType: 'application/pdf',
            archiveFileSizeBytes: 3,
          })
          .mockResolvedValueOnce({
            id: 'l-2',
            archiveFileStorageKey: null,
          })
          .mockResolvedValueOnce(null),
      } as unknown as IOutgoingLetterRepository,
      { getObjectStream } as unknown as StorageService,
    )

    const downloaded = await useCase.execute('l-1')
    expect(downloaded).toEqual({
      stream,
      contentType: 'application/pdf',
      contentLength: 3,
      originalName: 'surat.pdf',
    })
    expect(getObjectStream).toHaveBeenCalledWith(
      'correspondence/outgoing/l-1.pdf',
    )

    await expect(useCase.execute('l-2')).rejects.toBeInstanceOf(
      NotFoundException,
    )
    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
