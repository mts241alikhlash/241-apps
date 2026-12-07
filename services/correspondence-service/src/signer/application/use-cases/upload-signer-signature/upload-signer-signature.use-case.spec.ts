import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'
import { UploadSignerSignatureUseCase } from './upload-signer-signature.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const SIGNER_ID = '33333333-3333-4333-8333-333333333333'
const NOW = new Date('2026-12-07T00:00:00.000Z')
const PNG_BUFFER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PDF_BUFFER = Buffer.from('%PDF-1.7')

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
    signatureStorageKey: null,
    isDefault: true,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

function createHarness(
  initial: CorrespondenceSignerRecord | null,
  referencedBySnapshot = false,
) {
  const signers = {
    findById: vi.fn().mockResolvedValue(initial),
    setSignatureKey: vi.fn((id: string, key: string) =>
      Promise.resolve({
        ...(initial ?? sampleSigner({ id })),
        signatureStorageKey: key,
        updatedAt: NOW,
      }),
    ),
    isStorageKeyReferencedBySnapshot: vi
      .fn()
      .mockResolvedValue(referencedBySnapshot),
  } as unknown as ICorrespondenceSignerRepository

  const storage = {
    uploadFile: vi.fn((_buf: Buffer, key: string) => Promise.resolve(key)),
    deleteFile: vi.fn().mockResolvedValue(undefined),
  } as unknown as StorageService

  const auditExecute = vi.fn().mockResolvedValue(undefined)
  const createAuditLog = {
    execute: auditExecute,
  } as unknown as CreateAuditLogUseCase

  const useCase = new UploadSignerSignatureUseCase(
    signers,
    storage,
    createAuditLog,
  )
  return { useCase, signers, storage, auditExecute }
}

describe('UploadSignerSignatureUseCase', () => {
  it('rejects non-image payload before touching S3', async () => {
    const { useCase, storage } = createHarness(sampleSigner())

    await expect(
      useCase.execute({
        id: SIGNER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PDF_BUFFER,
          size: PDF_BUFFER.length,
          originalName: 'sig.png',
        },
      }),
    ).rejects.toThrow(BadRequestException)

    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('throws NotFoundException when signer does not exist before touching S3', async () => {
    const { useCase, storage } = createHarness(null)

    await expect(
      useCase.execute({
        id: SIGNER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'sig.png',
        },
      }),
    ).rejects.toThrow(NotFoundException)

    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('uploads signature and retains old key when referenced by OutgoingLetter.signerSnapshot', async () => {
    const oldKey = `correspondence/signatures/${SIGNER_ID}-old.png`
    const { useCase, signers, storage, auditExecute } = createHarness(
      sampleSigner({ signatureStorageKey: oldKey }),
      true,
    )

    const updated = await useCase.execute({
      id: SIGNER_ID,
      actorId: ACTOR_ID,
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'ttd.png',
      },
    })

    expect(updated.signatureStorageKey).toMatch(
      new RegExp(`^correspondence/signatures/${SIGNER_ID}-[0-9a-f-]+\\.png$`),
    )
    expect(signers.isStorageKeyReferencedBySnapshot).toHaveBeenCalledWith(
      oldKey,
    )
    expect(storage.deleteFile).not.toHaveBeenCalled()
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-signers.signature-upload',
        resource: 'correspondence_signer',
        resourceId: SIGNER_ID,
      }),
    )
  })

  it('deletes old signature key when unreferenced by any snapshot', async () => {
    const oldKey = `correspondence/signatures/${SIGNER_ID}-old.png`
    const { useCase, storage } = createHarness(
      sampleSigner({ signatureStorageKey: oldKey }),
      false,
    )

    await useCase.execute({
      id: SIGNER_ID,
      actorId: ACTOR_ID,
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'ttd.png',
      },
    })

    expect(storage.deleteFile).toHaveBeenCalledWith(oldKey)
  })

  it('deletes newly uploaded signature if database update fails', async () => {
    const { useCase, signers, storage } = createHarness(sampleSigner())
    vi.mocked(signers.setSignatureKey).mockRejectedValueOnce(
      new Error('db write error'),
    )

    await expect(
      useCase.execute({
        id: SIGNER_ID,
        actorId: ACTOR_ID,
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'ttd.png',
        },
      }),
    ).rejects.toThrow('db write error')

    expect(storage.deleteFile).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(`^correspondence/signatures/${SIGNER_ID}-[0-9a-f-]+\\.png$`),
      ),
    )
  })
})
