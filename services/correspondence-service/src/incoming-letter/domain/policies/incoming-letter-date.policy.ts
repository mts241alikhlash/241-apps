import { BadRequestException } from '@nestjs/common'

export function parseIncomingLetterDate(raw: string | Date): Date {
  const parsed = raw instanceof Date ? new Date(raw.getTime()) : new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Tanggal surat masuk tidak valid')
  }
  return parsed
}
