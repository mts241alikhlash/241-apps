import { BadRequestException } from '@nestjs/common'
import { toWibDate } from '../../../shared/domain/date.policy.js'

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseAccountingDate(value: string, timeZone: string): Date {
  const trimmed = value.trim()
  const dateOnly = DATE_ONLY_PATTERN.exec(trimmed)
  if (dateOnly) {
    const year = Number(dateOnly[1])
    const month = Number(dateOnly[2])
    const day = Number(dateOnly[3])
    const utcDate = new Date(Date.UTC(year, month - 1, day))
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      throw new BadRequestException('Invalid accounting date')
    }
    return utcDate
  }
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid accounting date')
  }
  return toWibDate(parsed, timeZone)
}
