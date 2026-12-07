import { BadRequestException, PayloadTooLargeException } from '@nestjs/common'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'

export const ALLOWED_FILE_KINDS = ['PDF', 'PNG', 'JPEG', 'WEBP'] as const
export type AllowedFileKind = (typeof ALLOWED_FILE_KINDS)[number]

export const IMAGE_FILE_KINDS: readonly AllowedFileKind[] = [
  'PNG',
  'JPEG',
  'WEBP',
]
export const ARCHIVE_FILE_KINDS: readonly AllowedFileKind[] = [
  'PDF',
  'PNG',
  'JPEG',
  'WEBP',
]

const KIND_METADATA: Record<
  AllowedFileKind,
  { mimeType: string; extension: string }
> = {
  PDF: { mimeType: 'application/pdf', extension: 'pdf' },
  PNG: { mimeType: 'image/png', extension: 'png' },
  JPEG: { mimeType: 'image/jpeg', extension: 'jpg' },
  WEBP: { mimeType: 'image/webp', extension: 'webp' },
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47]
const JPEG_MAGIC = [0xff, 0xd8, 0xff]
const RIFF_MAGIC = [0x52, 0x49, 0x46, 0x46]
const WEBP_MAGIC = [0x57, 0x45, 0x42, 0x50]

function matchesAt(buffer: Buffer, offset: number, bytes: number[]): boolean {
  return (
    buffer.length >= offset + bytes.length &&
    bytes.every((byte, index) => buffer[offset + index] === byte)
  )
}

function sniffKind(buffer: Buffer): AllowedFileKind | null {
  if (matchesAt(buffer, 0, PDF_MAGIC)) {
    return 'PDF'
  }
  if (matchesAt(buffer, 0, PNG_MAGIC)) {
    return 'PNG'
  }
  if (matchesAt(buffer, 0, JPEG_MAGIC)) {
    return 'JPEG'
  }
  if (matchesAt(buffer, 0, RIFF_MAGIC) && matchesAt(buffer, 8, WEBP_MAGIC)) {
    return 'WEBP'
  }
  return null
}

function normalizeOriginalName(rawName: string, extension: string): string {
  const cleaned = rawName
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\r\n\t]/g, ' ')
    .trim()
  if (!cleaned) {
    return `file.${extension}`
  }
  return cleaned.length > 255 ? cleaned.slice(0, 255) : cleaned
}

export function detectAllowedFileKind(
  buffer: Buffer,
  allowed: readonly AllowedFileKind[],
): { mimeType: string; extension: string } {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new BadRequestException('Berkas kosong atau tidak valid')
  }
  const kind = sniffKind(buffer)
  if (!kind || !allowed.includes(kind)) {
    throw new BadRequestException(
      `Format berkas tidak diizinkan. Format yang diterima: ${allowed.join(', ')}`,
    )
  }
  return KIND_METADATA[kind]
}

export interface ValidatedUploadResult {
  mimeType: string
  extension: string
  originalName: string
  sizeBytes: number
}

export function validateUploadedFile(
  file:
    | {
        buffer?: Buffer
        size?: number
        originalname?: string
        originalName?: string
      }
    | undefined,
  allowed: readonly AllowedFileKind[],
): ValidatedUploadResult {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new BadRequestException('Berkas wajib diunggah')
  }
  const size = file.size ?? file.buffer.length
  if (size > MAX_UPLOAD_BYTES || file.buffer.length > MAX_UPLOAD_BYTES) {
    throw new PayloadTooLargeException('Ukuran berkas maksimal 5 MB')
  }
  const detected = detectAllowedFileKind(file.buffer, allowed)
  return {
    mimeType: detected.mimeType,
    extension: detected.extension,
    originalName: normalizeOriginalName(
      file.originalName ?? file.originalname ?? '',
      detected.extension,
    ),
    sizeBytes: file.buffer.length,
  }
}
