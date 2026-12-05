import { BadRequestException } from '@nestjs/common'
import { toWibDate } from '../../shared/domain/date.policy.js'

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const ISO_OFFSET_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i

function toValidatedUtcDate(
  yearRaw: string,
  monthRaw: string,
  dayRaw: string,
): Date {
  const year = Number(yearRaw)
  const month = Number(monthRaw)
  const day = Number(dayRaw)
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

export function parseAccountingDate(value: string, timeZone: string): Date {
  const trimmed = value.trim()
  const dateOnly = DATE_ONLY_PATTERN.exec(trimmed)
  if (dateOnly) {
    return toValidatedUtcDate(dateOnly[1], dateOnly[2], dateOnly[3])
  }
  const isoMatch = ISO_OFFSET_PATTERN.exec(trimmed)
  if (!isoMatch) {
    throw new BadRequestException('Invalid accounting date')
  }
  toValidatedUtcDate(isoMatch[1], isoMatch[2], isoMatch[3])
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid accounting date')
  }
  return toWibDate(parsed, timeZone)
}
