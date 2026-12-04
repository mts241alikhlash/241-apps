import { PayloadTooLargeException } from '@nestjs/common'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import { ApiBadRequestException } from '../../../core/filters/api-exception.js'

export type ProofMimeType = 'application/pdf' | 'image/jpeg' | 'image/png'

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]
const JPEG_MAGIC = [0xff, 0xd8, 0xff]
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47]

const EXTENSIONS: Record<ProofMimeType, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  return (
    buffer.length >= bytes.length &&
    bytes.every((byte, index) => buffer[index] === byte)
  )
}

export function detectProofMagic(
  buffer: Buffer,
): { mimeType: ProofMimeType; extension: string } | null {
  const mimeType: ProofMimeType | null = startsWith(buffer, PDF_MAGIC)
    ? 'application/pdf'
    : startsWith(buffer, JPEG_MAGIC)
      ? 'image/jpeg'
      : startsWith(buffer, PNG_MAGIC)
        ? 'image/png'
        : null
  return mimeType ? { mimeType, extension: EXTENSIONS[mimeType] } : null
}

export function normalizeProofOriginalName(
  rawName: string,
  extension: string,
): string {
  const cleaned = rawName
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\r\n\t]/g, ' ')
    .trim()
  if (!cleaned || cleaned.length === 0) {
    return `proof.${extension}`
  }
  return cleaned.length > 255 ? cleaned.slice(0, 255) : cleaned
}

export interface ValidatedProofFile {
  mimeType: ProofMimeType
  extension: string
  originalName: string
  sizeBytes: number
}

export function validateProofFile(file?: {
  buffer: Buffer
  size: number
  originalName: string
}): ValidatedProofFile {
  if (!file || file.buffer.length === 0) {
    throw new ApiBadRequestException(
      'INVALID_PROOF_FILE',
      'Berkas bukti wajib dilampirkan',
    )
  }
  if (file.size > MAX_UPLOAD_BYTES || file.buffer.length > MAX_UPLOAD_BYTES) {
    throw new PayloadTooLargeException('Ukuran berkas bukti maksimal 5 MB')
  }
  const detected = detectProofMagic(file.buffer)
  if (!detected) {
    throw new ApiBadRequestException(
      'INVALID_PROOF_FILE',
      'Berkas bukti harus PDF, JPG, atau PNG',
    )
  }
  return {
    mimeType: detected.mimeType,
    extension: detected.extension,
    originalName: normalizeProofOriginalName(
      file.originalName,
      detected.extension,
    ),
    sizeBytes: file.buffer.length,
  }
}
