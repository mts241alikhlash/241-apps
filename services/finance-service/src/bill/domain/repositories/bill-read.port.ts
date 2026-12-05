import type { PayerKind } from '../../../shared/domain/enums.js'
import type { StudentBillRecord } from '../entities/bill.entity.js'

export interface ReceivablesSummary {
  totalReceivablesCents: bigint
  overdueReceivablesCents: bigint
}

export interface PayerReceivablesSummary {
  runningInstallmentRemainingCents: bigint
  overdueAmountCents: bigint
  totalRemainingCents: bigint
  unpaidBillCount: number
}

export interface UnpaidBillsReadFilter {
  payerKind?: PayerKind
  fundId?: string
  academicYearId?: string
  semesterId?: string
  overdueOnly?: boolean
  todayWib?: Date
  search?: string
}

export abstract class IBillReadPort {
  abstract getReceivablesSummary(todayWib: Date): Promise<ReceivablesSummary>
  abstract getPayerReceivablesSummary(
    payerUserId: string,
    todayWib: Date,
  ): Promise<PayerReceivablesSummary>
  abstract findUnpaidBills(
    filter: UnpaidBillsReadFilter,
  ): Promise<StudentBillRecord[]>
  abstract findAllByPayerUserId(
    payerUserId: string,
    filter?: { academicYearId?: string; fundId?: string },
  ): Promise<StudentBillRecord[]>
}
