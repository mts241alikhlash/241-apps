import type { Mock } from 'vitest'
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import { Readable } from 'node:stream'
import {
  StorageService,
  buildProofStorageKey,
  detectProofFile,
  validateProofUpload,
} from './storage.service.js'

function storageWith(send: Mock) {
  const settings: Record<string, unknown> = {
    S3_BUCKET: '241-apps',
    S3_SIGNED_URL_EXPIRY_SECONDS: 60,
    S3_ENDPOINT: 'http://localhost:9000',
    S3_REGION: 'us-east-1',
    S3_ACCESS_KEY_ID: 'key',
    S3_SECRET_ACCESS_KEY: 'secret',
  }
  const storage = new StorageService({
    get: vi.fn((name: string) => settings[name]),
  } as never)
  ;(storage as unknown as { client: { send: Mock } }).client = { send }
  return storage
}

describe('StorageService', () => {
  it('returns the stream with its type and length', async () => {
    const body = Readable.from(['abc'])
    const send = vi.fn().mockResolvedValue({
      Body: body,
      ContentType: 'application/pdf',
      ContentLength: 3,
    })

    const result = await storageWith(send).getObject('finance/proofs/a.pdf')

    expect(result).toEqual({
      stream: body,
      contentType: 'application/pdf',
      contentLength: 3,
    })
    expect(send).toHaveBeenCalledTimes(1)
    expect(
      (send.mock.calls[0][0] as { input: Record<string, string> }).input,
    ).toEqual({ Bucket: '241-apps', Key: 'finance/proofs/a.pdf' })
  })

  it.each(['NoSuchKey', 'NotFound'])('answers 404 for %s', async (name) => {
    const send = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('missing'), { name }))

    await expect(storageWith(send).getObject('k')).rejects.toThrow(
      new NotFoundException('Berkas tidak ditemukan di penyimpanan'),
    )
  })

  it('answers 500 for any other storage failure', async () => {
    const send = vi.fn().mockRejectedValue(new Error('connection reset'))

    await expect(storageWith(send).getObject('k')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    )
  })
})

describe('proof file magic-bytes and size validation', () => {
  it('detects PDF, JPEG, and PNG from magic bytes', () => {
    expect(detectProofFile(Buffer.from('%PDF-1.7'))).toEqual({
      mimeType: 'application/pdf',
      extension: 'pdf',
    })
    expect(detectProofFile(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toEqual({
      mimeType: 'image/jpeg',
      extension: 'jpg',
    })
    expect(
      detectProofFile(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])),
    ).toEqual({
      mimeType: 'image/png',
      extension: 'png',
    })
  })

  it('rejects executables disguised as PDF and oversized uploads', () => {
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00])
    expect(() =>
      validateProofUpload({ buffer: exe, size: exe.length }),
    ).toThrow(BadRequestException)

    const validPdf = Buffer.from('%PDF-1.4')
    expect(() =>
      validateProofUpload({ buffer: validPdf, size: MAX_UPLOAD_BYTES + 1 }),
    ).toThrow(PayloadTooLargeException)
  })

  it('builds storage keys under finance/proofs/', () => {
    expect(buildProofStorageKey('123e4567')).toBe('finance/proofs/123e4567')
  })
})
