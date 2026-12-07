import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'
import { DownloadSignerSignatureUseCase } from './download-signer-signature.use-case.js'

const SIGNER_ID = '33333333-3333-4333-8333-333333333333'
const NOW = new Date('2026-12-07T00:00:00.000Z')

function sampleSigner(
  overrides?: Partial<CorrespondenceSignerRecord>,
): CorrespondenceSignerRecord {
  return {
    id: SIGNER_ID,
    employeeId: null,
    userId: null,
    name: 'H. Ahmad Fauzi, S.Pd.I.',
    title: 'Kepala Madrasah',
    nip: null,
    signatureStorageKey: `correspondence/signatures/${SIGNER_ID}-1.png`,
    isDefault: true,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('DownloadSignerSignatureUseCase', () => {
  it('throws NotFoundException when signer or signature key is missing', async () => {
    const signers = {
      findById: vi
        .fn()
        .mockResolvedValue(sampleSigner({ signatureStorageKey: null })),
    } as unknown as ICorrespondenceSignerRepository
    const storage = {
      getObjectStream: vi.fn(),
    } as unknown as StorageService

    const useCase = new DownloadSignerSignatureUseCase(signers, storage)

    await expect(useCase.execute(SIGNER_ID)).rejects.toThrow(NotFoundException)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('streams signature image from StorageService', async () => {
    const stream = Readable.from(['png'])
    const signers = {
      findById: vi.fn().mockResolvedValue(sampleSigner()),
    } as unknown as ICorrespondenceSignerRepository
    const storage = {
      getObjectStream: vi.fn().mockResolvedValue({
        stream,
        contentType: 'image/png',
        contentLength: 3,
      }),
    } as unknown as StorageService

    const useCase = new DownloadSignerSignatureUseCase(signers, storage)
    const result = await useCase.execute(SIGNER_ID)

    expect(storage.getObjectStream).toHaveBeenCalledWith(
      `correspondence/signatures/${SIGNER_ID}-1.png`,
    )
    expect(result).toEqual({
      stream,
      contentType: 'image/png',
      contentLength: 3,
    })
  })
})
