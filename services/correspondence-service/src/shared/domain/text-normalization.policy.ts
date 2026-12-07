import { BadRequestException } from '@nestjs/common'

export function requireNonBlankText(value: string, label: string): string {
  const trimmed = value.trim()
  if (!trimmed) {
    throw new BadRequestException(`${label} tidak boleh kosong`)
  }
  return trimmed
}

export function normalizeNullableText(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) {
    return undefined
  }
  if (value === null) {
    return null
  }
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}
