import { BadRequestException, PayloadTooLargeException } from '@nestjs/common'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import {
  detectAllowedFileKind,
  validateUploadedFile,
} from './file-validation.policy.js'

describe('file-validation.policy', () => {
  it('detects PDF from magic bytes', () => {
    expect(
      detectAllowedFileKind(Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]), [
        'PDF',
      ]),
    ).toEqual({
      mimeType: 'application/pdf',
      extension: 'pdf',
    })
  })

  it('detects PNG, JPEG, and WebP from magic bytes', () => {
    expect(
      detectAllowedFileKind(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        ['PNG'],
      ),
    ).toEqual({
      mimeType: 'image/png',
      extension: 'png',
    })

    expect(
      detectAllowedFileKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), ['JPEG']),
    ).toEqual({
      mimeType: 'image/jpeg',
      extension: 'jpg',
    })

    const webp = Buffer.from('524946460000000057454250', 'hex')
    expect(detectAllowedFileKind(webp, ['WEBP'])).toEqual({
      mimeType: 'image/webp',
      extension: 'webp',
    })
  })

  it('rejects HTML/script payloads disguised as PDF or PNG', () => {
    expect(() =>
      detectAllowedFileKind(
        Buffer.from('<html><script>alert(1)</script></html>'),
        ['PDF', 'PNG'],
      ),
    ).toThrow(BadRequestException)
  })

  it('rejects valid magic bytes that are not in the allowed list', () => {
    expect(() =>
      detectAllowedFileKind(Buffer.from('%PDF-1.7'), ['PNG', 'JPEG', 'WEBP']),
    ).toThrow(BadRequestException)
  })

  it('rejects empty or non-buffer input', () => {
    expect(() => detectAllowedFileKind(Buffer.alloc(0), ['PDF'])).toThrow(
      BadRequestException,
    )
    expect(() =>
      detectAllowedFileKind('not-a-buffer' as unknown as Buffer, ['PDF']),
    ).toThrow(BadRequestException)
  })

  it('enforces upload presence, 5 MB cap, and filename sanitization', () => {
    expect(() => validateUploadedFile(undefined, ['PDF'])).toThrow(
      BadRequestException,
    )

    expect(() =>
      validateUploadedFile(
        { buffer: Buffer.from('%PDF-1.7'), size: MAX_UPLOAD_BYTES + 1 },
        ['PDF'],
      ),
    ).toThrow(PayloadTooLargeException)

    expect(
      validateUploadedFile(
        {
          buffer: Buffer.from('%PDF-1.7'),
          size: 8,
          originalname: '../folder/surat\nresmi.pdf',
        },
        ['PDF'],
      ),
    ).toEqual({
      mimeType: 'application/pdf',
      extension: 'pdf',
      originalName: 'surat resmi.pdf',
      sizeBytes: 8,
    })
  })
})
