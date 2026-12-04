import { BadRequestException } from '@nestjs/common'
import type { FiscalPeriodStatus } from '../../../shared/domain/enums.js'

export interface FiscalPeriod {
  id: string
  year: number
  month: number
  status: FiscalPeriodStatus
  closedBy: string | null
  closedAt: Date | null
  reopenReason: string | null
  reopenedBy: string | null
  reopenedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export function assertValidPeriod(year: number, month: number): void {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new BadRequestException('Year must be between 2000 and 2100')
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new BadRequestException('Month must be between 1 and 12')
  }
}
