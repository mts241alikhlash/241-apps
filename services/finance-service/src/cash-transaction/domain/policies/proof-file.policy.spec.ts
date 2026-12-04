import { PayloadTooLargeException } from '@nestjs/common'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import {
  normalizeProofOriginalName,
  validateProofFile,
} from './proof-file.policy.js'

describe('proof-file.policy', () => {
  it('accepts PDF, JPEG, and PNG magic bytes', () => {
    expect(
      validateProofFile({
        buffer: Buffer.from('%PDF-1.7\n'),
        size: 9,
        originalName: 'kuitansi.pdf',
      }),
    ).toEqual({
      mimeType: 'application/pdf',
      extension: 'pdf',
      originalName: 'kuitansi.pdf',
      sizeBytes: 9,
    })

    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00])
    expect(
      validateProofFile({
        buffer: jpg,
        size: jpg.length,
        originalName: 'foto.jpg',
      }),
    ).toEqual({
      mimeType: 'image/jpeg',
      extension: 'jpg',
      originalName: 'foto.jpg',
      sizeBytes: 5,
    })

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])
    expect(
      validateProofFile({
        buffer: png,
        size: png.length,
        originalName: 'scan.png',
      }),
    ).toEqual({
      mimeType: 'image/png',
      extension: 'png',
      originalName: 'scan.png',
      sizeBytes: 6,
    })
  })

  it('rejects executables disguised as PDF with 400 INVALID_PROOF_FILE', () => {
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03])

    expect(() =>
      validateProofFile({
        buffer: exe,
        size: exe.length,
        originalName: 'invoice.pdf',
      }),
    ).toThrowError(ApiBadRequestException)

    try {
      validateProofFile({
        buffer: exe,
        size: exe.length,
        originalName: 'invoice.pdf',
      })
    } catch (error) {
      expect((error as ApiBadRequestException).code).toBe('INVALID_PROOF_FILE')
    }
  })

  it('rejects files exceeding 5 MB with PayloadTooLargeException', () => {
    const pdf = Buffer.from('%PDF-1.4')
    expect(() =>
      validateProofFile({
        buffer: pdf,
        size: MAX_UPLOAD_BYTES + 1,
        originalName: 'big.pdf',
      }),
    ).toThrow(PayloadTooLargeException)
  })

  it('normalizes blank or overly long original file names to max 255 characters', () => {
    expect(normalizeProofOriginalName('   ', 'pdf')).toBe('proof.pdf')
    const longName = `${'a'.repeat(300)}.pdf`
    expect(normalizeProofOriginalName(longName, 'pdf').length).toBe(255)
  })
})
