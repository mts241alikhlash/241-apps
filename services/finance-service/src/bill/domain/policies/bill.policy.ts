import { ConflictException, NotFoundException } from '@nestjs/common'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../core/filters/api-exception.js'
import type { StudentFeeConcessionRecord } from '../../../fee-config/domain/entities/fee-config.entity.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type {
  BillAdjustmentKind,
  BillStatus,
} from '../../../shared/domain/enums.js'
import { assertPositiveCents } from '../../../shared/domain/money.policy.js'
import type {
  StudentBillItemRecord,
  StudentBillRecord,
} from '../entities/bill.entity.js'

export interface BillJournalLineItemInput {
  receivableCoaId: string
  revenueCoaId: string
  fundId: string
  categoryId: string
  description: string
  amountCents: bigint
}

export function selectActiveConcessionForDate(
  concessions: readonly StudentFeeConcessionRecord[],
  userId: string,
  feeTypeId: string,
  issueDate: Date,
): StudentFeeConcessionRecord | null {
  const issueTime = issueDate.getTime()
  for (const concession of concessions) {
    if (!concession.isActive) continue
    if (concession.userId !== userId || concession.feeTypeId !== feeTypeId) {
      continue
    }
    if (concession.effectiveFrom.getTime() > issueTime) continue
    if (
      concession.effectiveTo !== null &&
      concession.effectiveTo.getTime() < issueTime
    ) {
      continue
    }
    return concession
  }
  return null
}

export function computeBillItemRemainingCents(item: {
  isVoided?: boolean
  amountCents: bigint
  waivedAmountCents: bigint
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
}): bigint {
  if (item.isVoided) {
    return 0n
  }
  return (
    item.amountCents -
    item.waivedAmountCents -
    item.writtenOffAmountCents -
    item.paidAmountCents
  )
}

export function computeBillRemainingCents(bill: {
  status?: BillStatus
  totalAmountCents: bigint
  waivedAmountCents: bigint
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
}): bigint {
  if (bill.status === 'VOIDED') {
    return 0n
  }
  return (
    bill.totalAmountCents -
    bill.waivedAmountCents -
    bill.writtenOffAmountCents -
    bill.paidAmountCents
  )
}

export function computeBillStatus(input: {
  status: BillStatus
  totalAmountCents: bigint
  waivedAmountCents: bigint
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
}): BillStatus {
  if (input.status === 'VOIDED') {
    return 'VOIDED'
  }
  const remaining = computeBillRemainingCents(input)
  if (remaining <= 0n) {
    if (input.writtenOffAmountCents > 0n) {
      return 'WRITTEN_OFF'
    }
    if (input.paidAmountCents > 0n) {
      return 'PAID'
    }
    return 'WAIVED'
  }
  return input.paidAmountCents > 0n ? 'PARTIAL' : 'OPEN'
}

export function buildBillIssueJournalLines(input: {
  billNumber: string
  payerNameSnapshot: string
  isOpeningBalance: boolean
  items: readonly BillJournalLineItemInput[]
  fundsById: ReadonlyMap<string, Fund>
  netAssetAccountIds: {
    unrestrictedId: string | null
    restrictedId: string | null
  }
}): PostJournalLineInput[] {
  const lines: PostJournalLineInput[] = []
  for (const item of input.items) {
    const fund = input.fundsById.get(item.fundId)
    if (!fund) {
      throw new NotFoundException(`Fund ${item.fundId} not found`)
    }
    if (fund.kind === 'SAVINGS') {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        'Bills cannot target a SAVINGS fund',
      )
    }

    lines.push({
      accountId: item.receivableCoaId,
      fundId: item.fundId,
      categoryId: null,
      debitCents: item.amountCents,
      creditCents: 0n,
      memo: `${input.billNumber} - ${item.description}`,
    })

    if (input.isOpeningBalance) {
      const netAssetAccountId =
        fund.restriction === 'RESTRICTED'
          ? input.netAssetAccountIds.restrictedId
          : input.netAssetAccountIds.unrestrictedId
      if (!netAssetAccountId) {
        throw new NotFoundException(
          `System net asset account for ${fund.restriction} is missing`,
        )
      }
      lines.push({
        accountId: netAssetAccountId,
        fundId: item.fundId,
        categoryId: null,
        debitCents: 0n,
        creditCents: item.amountCents,
        memo: `${input.payerNameSnapshot} - ${item.description}`,
      })
    } else {
      lines.push({
        accountId: item.revenueCoaId,
        fundId: item.fundId,
        categoryId: item.categoryId,
        debitCents: 0n,
        creditCents: item.amountCents,
        memo: `${input.payerNameSnapshot} - ${item.description}`,
      })
    }
  }
  return lines
}

export function buildBillAdjustmentJournalLines(input: {
  billNumber: string
  kind: BillAdjustmentKind
  adjustmentCoaId: string
  receivableCoaId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  reason: string
}): PostJournalLineInput[] {
  return [
    {
      accountId: input.adjustmentCoaId,
      fundId: input.fundId,
      categoryId: input.categoryId,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: input.reason,
    },
    {
      accountId: input.receivableCoaId,
      fundId: input.fundId,
      categoryId: null,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.billNumber,
    },
  ]
}

export function assertBillAdjustable(
  bill: StudentBillRecord,
  itemId: string,
  amountCents: bigint,
): StudentBillItemRecord {
  assertPositiveCents(amountCents, 'amount')
  if (bill.status === 'VOIDED') {
    throw new ApiConflictException(
      'BILL_ALREADY_VOIDED',
      'Cannot adjust a voided bill',
    )
  }
  const item = bill.items.find((candidate) => candidate.id === itemId)
  if (!item) {
    throw new NotFoundException('Bill item not found on this bill')
  }
  if (item.isVoided) {
    throw new ApiConflictException(
      'BILL_ALREADY_VOIDED',
      'Cannot adjust a voided bill item',
    )
  }
  const remaining = computeBillItemRemainingCents(item)
  if (amountCents > remaining) {
    throw new ConflictException(
      'Adjustment amount exceeds remaining bill item balance',
    )
  }
  return item
}

export function assertBillVoidable(bill: StudentBillRecord): void {
  if (bill.status === 'VOIDED') {
    throw new ApiConflictException(
      'BILL_ALREADY_VOIDED',
      'Bill is already voided',
    )
  }
  if (bill.paidAmountCents > 0n) {
    throw new ApiConflictException(
      'BILL_HAS_PAYMENTS',
      'Cannot void a bill that has recorded payments',
    )
  }
}

export function monthlyBillLockKey(
  payerUserId: string,
  feeTypeId: string,
  periodYear: number,
  periodMonth: number,
): string {
  return `bill_monthly:${payerUserId}:${feeTypeId}:${periodYear}:${String(periodMonth).padStart(2, '0')}`
}
