import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { AdmissionPaymentRef } from '../../../platform/admission-payments/admission-payments.port.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import type {
  AdmissionPaymentQueueItem,
  PostedIntegrationJournalRef,
} from '../entities/integration.entity.js'

export const ADMISSION_SOURCE_REF_PREFIX = 'ADMISSION_PAYMENT:'
export const PPDB_FUND_CODE = 'PPDB'
export const DEFAULT_PPDB_CATEGORY_CODES = [
  'PENDAFTARAN_PPDB',
  'PPDB_PENDAFTARAN',
] as const

export interface ValidatedAdmissionSelection {
  payment: AdmissionPaymentRef
  amountCents: bigint
}

export function admissionSourceRef(paymentId: string): string {
  return `${ADMISSION_SOURCE_REF_PREFIX}${paymentId}`
}

export function buildAdmissionPaymentQueue(
  payments: readonly AdmissionPaymentRef[],
  postedBySourceRef: ReadonlyMap<string, PostedIntegrationJournalRef>,
): AdmissionPaymentQueueItem[] {
  const items: AdmissionPaymentQueueItem[] = []
  for (const payment of payments) {
    if (payment.amount <= 0) continue
    const posted = postedBySourceRef.get(admissionSourceRef(payment.paymentId))
    if (payment.status !== 'VERIFIED' && !posted) continue

    items.push({
      paymentId: payment.paymentId,
      applicationId: payment.applicationId,
      registrationNumber: payment.registrationNumber,
      applicantName: payment.applicantName,
      waveName: payment.waveName,
      amount: payment.amount,
      status: payment.status,
      transferDate: payment.transferDate,
      verifiedAt: payment.verifiedAt,
      bankAccount: payment.bankAccount,
      importedJournalId: posted?.id ?? null,
      importedEntryNumber: posted?.entryNumber ?? null,
      statusMismatch: posted !== undefined && payment.status !== 'VERIFIED',
    })
  }
  return items
}

export function assertUniqueNonEmptyPaymentIds(
  paymentIds: readonly string[],
): void {
  if (paymentIds.length === 0) {
    throw new BadRequestException('At least one paymentId is required')
  }
  const seen = new Set<string>()
  for (const paymentId of paymentIds) {
    if (seen.has(paymentId)) {
      throw new ApiBadRequestException(
        'INVALID_ADMISSION_PAYMENT',
        'Duplicate paymentIds are not allowed',
      )
    }
    seen.add(paymentId)
  }
}

export function validateAdmissionPaymentSelection(
  paymentIds: readonly string[],
  paymentsById: ReadonlyMap<string, AdmissionPaymentRef>,
): ValidatedAdmissionSelection[] {
  assertUniqueNonEmptyPaymentIds(paymentIds)

  const resolved: ValidatedAdmissionSelection[] = []
  for (const paymentId of paymentIds) {
    const payment = paymentsById.get(paymentId)
    if (!payment) {
      throw new NotFoundException(`Admission payment ${paymentId} not found`)
    }
    if (payment.amount <= 0) {
      throw new ApiBadRequestException(
        'INVALID_ADMISSION_PAYMENT',
        `Admission payment ${paymentId} has non-positive amount`,
      )
    }
    if (payment.status !== 'VERIFIED') {
      throw new ApiBadRequestException(
        'INVALID_ADMISSION_PAYMENT',
        `Admission payment ${paymentId} must have VERIFIED status`,
      )
    }
    const amountCents = parseRupiahToCents(payment.amount)
    if (amountCents <= 0n) {
      throw new ApiBadRequestException(
        'INVALID_ADMISSION_PAYMENT',
        `Admission payment ${paymentId} has non-positive amount`,
      )
    }
    resolved.push({ payment, amountCents })
  }
  return resolved
}

export function validateAdmissionPostingTargets(input: {
  cashAccount: CashAccount | null
  ppdbFund: Fund | null
}): { cashAccount: CashAccount; ppdbFund: Fund } {
  if (!input.cashAccount) {
    throw new NotFoundException('Cash account not found')
  }
  if (!input.cashAccount.isActive) {
    throw new BadRequestException('Cash account is inactive')
  }
  if (!input.ppdbFund) {
    throw new NotFoundException('Fund PPDB not found')
  }
  if (!input.ppdbFund.isActive) {
    throw new BadRequestException('Fund PPDB is inactive')
  }
  return {
    cashAccount: input.cashAccount,
    ppdbFund: input.ppdbFund,
  }
}

export function pickDefaultPpdbInflowCategory(
  categories: readonly TransactionCategory[],
  ppdbFundId: string,
): TransactionCategory {
  const candidates = categories.filter(
    (category) =>
      category.fundId === ppdbFundId &&
      category.direction === 'INFLOW' &&
      category.isActive,
  )
  for (const preferredCode of DEFAULT_PPDB_CATEGORY_CODES) {
    const exact = candidates.find((category) => category.code === preferredCode)
    if (exact) return exact
  }
  const fallback = candidates[0]
  if (!fallback) {
    throw new NotFoundException('Default PPDB inflow category not found')
  }
  return fallback
}

export function buildAdmissionImportJournalLines(input: {
  cashCoaAccountId: string
  revenueCoaAccountId: string
  ppdbFundId: string
  ppdbCategoryId: string
  payment: AdmissionPaymentRef
  amountCents: bigint
}): PostJournalLineInput[] {
  const memo = `${input.payment.registrationNumber} - ${input.payment.applicantName} (${input.payment.waveName})`
  return [
    {
      accountId: input.cashCoaAccountId,
      fundId: input.ppdbFundId,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo,
    },
    {
      accountId: input.revenueCoaAccountId,
      fundId: input.ppdbFundId,
      categoryId: input.ppdbCategoryId,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo,
    },
  ]
}
