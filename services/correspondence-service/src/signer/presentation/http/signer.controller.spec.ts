import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CreateSignerUseCase } from '../../application/use-cases/create-signer/create-signer.use-case.js'
import type { DeleteSignerUseCase } from '../../application/use-cases/delete-signer/delete-signer.use-case.js'
import type { DownloadSignerSignatureUseCase } from '../../application/use-cases/download-signer-signature/download-signer-signature.use-case.js'
import type { ListSignersUseCase } from '../../application/use-cases/list-signers/list-signers.use-case.js'
import type { UpdateSignerUseCase } from '../../application/use-cases/update-signer/update-signer.use-case.js'
import type { UploadSignerSignatureUseCase } from '../../application/use-cases/upload-signer-signature/upload-signer-signature.use-case.js'
import type { CorrespondenceSignerRecord } from '../../domain/entities/correspondence-signer.entity.js'
import { SignerController } from './signer.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'kepalatu',
  sessionId: 'session-1',
  roles: ['HEAD_OF_ADMINISTRATION'],
}

const SIGNER_ID = '33333333-3333-4333-8333-333333333333'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_SIGNER: CorrespondenceSignerRecord = {
  id: SIGNER_ID,
  employeeId: null,
  userId: null,
  name: 'H. Ahmad Fauzi, S.Pd.I.',
  title: 'Kepala Madrasah',
  nip: '197501012005011001',
  signatureStorageKey: `correspondence/signatures/${SIGNER_ID}-1.png`,
  isDefault: true,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('SignerController', () => {
  it('lists, mutates, omits deletedAt, and streams signature with security headers', async () => {
    const stream = Readable.from(['png'])
    const controller = new SignerController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_SIGNER]),
      } as unknown as ListSignersUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SIGNER),
      } as unknown as CreateSignerUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SIGNER),
      } as unknown as UpdateSignerUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteSignerUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SIGNER),
      } as unknown as UploadSignerSignatureUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          stream,
          contentType: 'image/png',
          contentLength: 3,
        }),
      } as unknown as DownloadSignerSignatureUseCase,
    )

    const listed = await controller.list({ includeInactive: true })
    expect(listed).toHaveLength(1)
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0].createdAt).toBe('2026-12-07T00:00:00.000Z')

    const created = await controller.create(ACTOR, {
      name: SAMPLE_SIGNER.name,
      title: SAMPLE_SIGNER.title,
    })
    expect(created.id).toBe(SIGNER_ID)

    const updated = await controller.update(ACTOR, SIGNER_ID, {
      title: 'Kepala Madrasah',
    })
    expect(updated.title).toBe('Kepala Madrasah')

    await expect(controller.remove(ACTOR, SIGNER_ID)).resolves.toBeUndefined()

    const uploaded = await controller.uploadSignature(ACTOR, SIGNER_ID, {
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      size: 4,
      originalname: 'ttd.png',
    } as Express.Multer.File)
    expect(uploaded.signatureStorageKey).toBe(SAMPLE_SIGNER.signatureStorageKey)

    const setHeaders = vi.fn()
    const res = { set: setHeaders } as unknown as Response
    const downloaded = await controller.downloadSignature(SIGNER_ID, res)
    expect(downloaded).toBeInstanceOf(StreamableFile)
    expect(setHeaders).toHaveBeenCalledWith({
      'Content-Type': 'image/png',
      'Content-Length': '3',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })
})
