import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { DownloadIncomingFileUseCase } from './download-incoming-file.use-case.js'

const LETTER_ID = '66666666-6666-4666-8666-666666666666'

describe('DownloadIncomingFileUseCase', () => {
  it('streams stored incoming file metadata and throws NotFoundException when letter or file is absent', async () => {
    const stream = Readable.from(['pdf-bytes'])
    const getObjectStream = vi.fn().mockResolvedValue({
      stream,
      contentType: 'application/pdf',
      contentLength: 9,
    })

    const useCase = new DownloadIncomingFileUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce({
            id: LETTER_ID,
            fileStorageKey: 'correspondence/incoming/abc.pdf',
            fileMimeType: 'application/pdf',
            fileSizeBytes: 9,
            fileOriginalName: 'surat-masuk.pdf',
          })
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            id: LETTER_ID,
            fileStorageKey: null,
          }),
      } as unknown as IIncomingLetterRepository,
      { getObjectStream } as unknown as StorageService,
    )

    const downloaded = await useCase.execute(LETTER_ID)
    expect(downloaded).toEqual({
      stream,
      contentType: 'application/pdf',
      contentLength: 9,
      originalName: 'surat-masuk.pdf',
    })
    expect(getObjectStream).toHaveBeenCalledWith(
      'correspondence/incoming/abc.pdf',
    )

    await expect(useCase.execute(LETTER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
    await expect(useCase.execute(LETTER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
