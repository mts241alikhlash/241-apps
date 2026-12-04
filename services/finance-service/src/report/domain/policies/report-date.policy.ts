import { BadRequestException } from '@nestjs/common'
import { periodOfDate, toWibDate } from '../../../shared/domain/date.policy.js'

export function resolveDateRange(input: {
  fromDate?: Date
  toDate?: Date
  timeZone: string
}): { fromDate: Date; toDate: Date } {
  const toDate = input.toDate ?? toWibDate(new Date(), input.timeZone)
  const fromDate =
    input.fromDate ??
    (() => {
      const { year, month } = periodOfDate(toDate)
      return new Date(Date.UTC(year, month - 1, 1))
    })()

  if (fromDate.getTime() > toDate.getTime()) {
    throw new BadRequestException('fromDate cannot be after toDate')
  }
  return { fromDate, toDate }
}

export function resolveAsOfDate(input: {
  asOfDate?: Date
  timeZone: string
}): Date {
  return input.asOfDate ?? toWibDate(new Date(), input.timeZone)
}
