import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { PayrollRunRef } from '../../../platform/payroll-runs/payroll-runs.port.js'
import {
  parseRupiahToCents,
  sumCents,
} from '../../../shared/domain/money.policy.js'
import type { PostedIntegrationJournalRef } from '../entities/integration.entity.js'
import {
  comparePayrollRunOrder,
  formatPayrollPeriodLabel,
  payrollSourceRef,
} from './payroll-queue.policy.js'

export const PAYROLL_EXPENSE_COA_CODE = '5101'
export const PREFERRED_PAYROLL_CATEGORY_CODES = [
  'GAJI_HONOR_PEGAWAI',
  'BELANJA_HONOR_BOS',
  'KEPANITIAAN_PPDB',
  'HONOR_PENGAWAS',
] as const

export interface PayrollFundAllocationInput {
  fundId: string
  amountCents: bigint
}

export interface ResolvedPayrollFundAllocation {
  fund: Fund
  amountCents: bigint
}

export function validatePayrollAllocationInputs(
  allocations: readonly PayrollFundAllocationInput[],
): void {
  if (allocations.length === 0) {
    throw new ApiBadRequestException(
      'INVALID_PAYROLL_ALLOCATION',
      'At least one fund allocation is required',
    )
  }

  const seenFundIds = new Set<string>()
  for (const alloc of allocations) {
    if (alloc.amountCents <= 0n) {
      throw new ApiBadRequestException(
        'INVALID_PAYROLL_ALLOCATION',
        'Payroll allocation amount must be greater than zero',
      )
    }
    if (seenFundIds.has(alloc.fundId)) {
      throw new ApiBadRequestException(
        'INVALID_PAYROLL_ALLOCATION',
        'Duplicate fundId in payroll allocations is not allowed',
      )
    }
    seenFundIds.add(alloc.fundId)
  }
}

export function validatePayrollPostTarget(
  runs: readonly PayrollRunRef[],
  payrollRunId: string,
): { targetRun: PayrollRunRef; samePeriodRuns: PayrollRunRef[] } {
  const targetRun = runs.find((run) => run.id === payrollRunId)
  if (!targetRun) {
    throw new NotFoundException(`Payroll run ${payrollRunId} not found`)
  }
  if (targetRun.status !== 'APPROVED') {
    throw new ConflictException(
      'Only APPROVED payroll runs can be posted to finance',
    )
  }

  const samePeriodRuns = runs.filter(
    (run) => run.year === targetRun.year && run.month === targetRun.month,
  )
  const isSuperseded = samePeriodRuns.some(
    (run) =>
      run.status === 'APPROVED' && comparePayrollRunOrder(run, targetRun) > 0,
  )
  if (isSuperseded) {
    throw new ApiConflictException(
      'SUPERSEDED_PAYROLL_RUN',
      `Payroll run ${payrollRunId} is superseded by a newer APPROVED run`,
    )
  }

  return { targetRun, samePeriodRuns }
}

export function validatePayrollDeltaAndFunds(input: {
  targetRun: PayrollRunRef
  postedEntries: readonly PostedIntegrationJournalRef[]
  allocations: readonly PayrollFundAllocationInput[]
  cashAccount: CashAccount | null
  fundsById: ReadonlyMap<string, Fund>
}): {
  postedNetBeforeCents: bigint
  deltaNetCents: bigint
  cashAccount: CashAccount
  resolvedAllocations: ResolvedPayrollFundAllocation[]
} {
  validatePayrollAllocationInputs(input.allocations)

  const targetRef = payrollSourceRef(input.targetRun.id)
  if (input.postedEntries.some((entry) => entry.sourceRef === targetRef)) {
    throw new ApiConflictException(
      'ALREADY_IMPORTED',
      `Payroll run ${input.targetRun.id} has already been imported`,
    )
  }

  const postedNetBeforeCents = sumCents(
    input.postedEntries.map((entry) => entry.cashNetOutflowCents),
  )
  const runNetCents = parseRupiahToCents(input.targetRun.totals.net)
  const deltaNetCents = runNetCents - postedNetBeforeCents

  if (deltaNetCents === 0n) {
    throw new ApiBadRequestException(
      'INVALID_PAYROLL_ALLOCATION',
      'Payroll run has zero unposted delta and requires no cash journal entry',
    )
  }

  const absDeltaCents = deltaNetCents < 0n ? -deltaNetCents : deltaNetCents
  const allocatedCents = sumCents(
    input.allocations.map((alloc) => alloc.amountCents),
  )
  if (allocatedCents !== absDeltaCents) {
    throw new ApiBadRequestException(
      'INVALID_PAYROLL_ALLOCATION',
      'Sum of payroll fund allocations must match absolute delta net amount',
    )
  }

  if (!input.cashAccount) {
    throw new NotFoundException('Cash account not found')
  }
  if (!input.cashAccount.isActive) {
    throw new BadRequestException('Cash account is inactive')
  }

  const resolvedAllocations: ResolvedPayrollFundAllocation[] = []
  for (const alloc of input.allocations) {
    const fund = input.fundsById.get(alloc.fundId)
    if (!fund) {
      throw new NotFoundException(`Fund ${alloc.fundId} not found`)
    }
    if (fund.kind === 'SAVINGS') {
      throw new ApiConflictException(
        'SAVINGS_TRANSFER_FORBIDDEN',
        'Payroll allocations cannot target a SAVINGS fund',
      )
    }
    if (!fund.isActive) {
      throw new BadRequestException(`Fund ${fund.code} is inactive`)
    }
    resolvedAllocations.push({ fund, amountCents: alloc.amountCents })
  }

  return {
    postedNetBeforeCents,
    deltaNetCents,
    cashAccount: input.cashAccount,
    resolvedAllocations,
  }
}

export function validatePayrollExpenseAccount(
  account: Account | null,
  code: string,
): Account {
  if (!account) {
    throw new NotFoundException(`Payroll expense account ${code} not found`)
  }
  if (!account.isActive || !account.isPosting) {
    throw new BadRequestException(
      `Payroll expense account ${code} must be an active posting account`,
    )
  }
  return account
}

export function validateRecoveryAccount(
  account: Account | null,
  code: string,
): Account {
  if (!account) {
    throw new NotFoundException(`Recovery account ${code} not found`)
  }
  if (
    !account.isActive ||
    !account.isPosting ||
    (account.type !== 'REVENUE' && account.type !== 'EXPENSE')
  ) {
    throw new ApiBadRequestException(
      'INVALID_PAYROLL_ALLOCATION',
      `Recovery account ${code} must be an active posting REVENUE or EXPENSE account`,
    )
  }
  return account
}

export function pickPayrollCategoryIdForFund(
  categories: readonly TransactionCategory[],
  targetAccount: Account,
  fundId: string,
): string | null {
  const expectedDirection =
    targetAccount.type === 'REVENUE' ? 'INFLOW' : 'OUTFLOW'
  const matches = categories.filter(
    (category) =>
      category.fundId === fundId &&
      category.isActive &&
      category.coaAccountId === targetAccount.id &&
      category.direction === expectedDirection,
  )
  for (const preferredCode of PREFERRED_PAYROLL_CATEGORY_CODES) {
    const preferred = matches.find(
      (category) => category.code === preferredCode,
    )
    if (preferred) return preferred.id
  }
  return matches[0]?.id ?? null
}

export function buildPayrollImportJournalLines(input: {
  run: PayrollRunRef
  deltaNetCents: bigint
  cashCoaAccountId: string
  contraAccountId: string
  allocations: readonly {
    fund: Fund
    amountCents: bigint
    categoryId: string | null
  }[]
}): PostJournalLineInput[] {
  const periodLabel = formatPayrollPeriodLabel(input.run.year, input.run.month)
  const lines: PostJournalLineInput[] = []

  if (input.deltaNetCents > 0n) {
    for (const alloc of input.allocations) {
      const memo = `Pembayaran gaji ${periodLabel} (${alloc.fund.code})`
      lines.push({
        accountId: input.contraAccountId,
        fundId: alloc.fund.id,
        categoryId: alloc.categoryId,
        debitCents: alloc.amountCents,
        creditCents: 0n,
        memo,
      })
      lines.push({
        accountId: input.cashCoaAccountId,
        fundId: alloc.fund.id,
        debitCents: 0n,
        creditCents: alloc.amountCents,
        memo,
      })
    }
    return lines
  }

  for (const alloc of input.allocations) {
    const memo = `Penyesuaian turun gaji ${periodLabel} (${alloc.fund.code})`
    lines.push({
      accountId: input.cashCoaAccountId,
      fundId: alloc.fund.id,
      debitCents: alloc.amountCents,
      creditCents: 0n,
      memo,
    })
    lines.push({
      accountId: input.contraAccountId,
      fundId: alloc.fund.id,
      categoryId: alloc.categoryId,
      debitCents: 0n,
      creditCents: alloc.amountCents,
      memo,
    })
  }
  return lines
}
