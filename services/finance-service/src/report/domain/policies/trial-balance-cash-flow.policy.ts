import type {
  AccountType,
  JournalSourceType,
  NormalBalance,
} from '../../../shared/domain/enums.js'
import { sumCents } from '../../../shared/domain/money.policy.js'
import type {
  CashFlowItem,
  CashFlowReport,
  TrialBalanceReport,
  TrialBalanceRow,
} from '../entities/report.entity.js'

export interface RawTrialBalanceRow {
  accountId: string
  accountCode: string
  accountName: string
  accountType: AccountType
  normalBalance: NormalBalance
  openingDebitCents: bigint
  openingCreditCents: bigint
  periodDebitCents: bigint
  periodCreditCents: bigint
}

export interface RawCashFlowAggregate {
  effectiveSourceType: JournalSourceType
  categoryId: string | null
  categoryCode: string | null
  categoryName: string | null
  netCents: bigint
}

export function buildTrialBalanceReport(input: {
  fromDate: Date | null
  asOfDate: Date
  fundId: string | null
  rows: readonly RawTrialBalanceRow[]
}): TrialBalanceReport {
  const rows: TrialBalanceRow[] = []

  for (const raw of input.rows) {
    const openingNet = raw.openingDebitCents - raw.openingCreditCents
    const openingDebitCents = openingNet > 0n ? openingNet : 0n
    const openingCreditCents = openingNet < 0n ? -openingNet : 0n
    const endingNet =
      openingNet + (raw.periodDebitCents - raw.periodCreditCents)
    const endingDebitCents = endingNet > 0n ? endingNet : 0n
    const endingCreditCents = endingNet < 0n ? -endingNet : 0n

    if (
      openingDebitCents === 0n &&
      openingCreditCents === 0n &&
      raw.periodDebitCents === 0n &&
      raw.periodCreditCents === 0n &&
      endingDebitCents === 0n &&
      endingCreditCents === 0n
    ) {
      continue
    }

    rows.push({
      accountId: raw.accountId,
      accountCode: raw.accountCode,
      accountName: raw.accountName,
      accountType: raw.accountType,
      normalBalance: raw.normalBalance,
      openingDebitCents,
      openingCreditCents,
      periodDebitCents: raw.periodDebitCents,
      periodCreditCents: raw.periodCreditCents,
      endingDebitCents,
      endingCreditCents,
    })
  }

  rows.sort((left, right) => left.accountCode.localeCompare(right.accountCode))

  const totalOpeningDebitCents = sumCents(rows.map((r) => r.openingDebitCents))
  const totalOpeningCreditCents = sumCents(
    rows.map((r) => r.openingCreditCents),
  )
  const totalPeriodDebitCents = sumCents(rows.map((r) => r.periodDebitCents))
  const totalPeriodCreditCents = sumCents(rows.map((r) => r.periodCreditCents))
  const totalDebitCents = sumCents(rows.map((r) => r.endingDebitCents))
  const totalCreditCents = sumCents(rows.map((r) => r.endingCreditCents))

  return {
    fromDate: input.fromDate,
    asOfDate: input.asOfDate,
    fundId: input.fundId,
    rows,
    totalOpeningDebitCents,
    totalOpeningCreditCents,
    totalPeriodDebitCents,
    totalPeriodCreditCents,
    totalDebitCents,
    totalCreditCents,
    isBalanced:
      totalDebitCents === totalCreditCents &&
      totalPeriodDebitCents === totalPeriodCreditCents,
  }
}

const SOURCE_LABELS: Record<JournalSourceType, string> = {
  OPENING_BALANCE: 'Saldo Awal Kas',
  CASH_INFLOW: 'Penerimaan Kas Lainnya',
  CASH_OUTFLOW: 'Pengeluaran Kas Lainnya',
  CASH_TRANSFER: 'Mutasi Antar Kas/Bank',
  FUND_TRANSFER: 'Mutasi Antar Pos/Dana',
  BILL_ISSUE: 'Penerbitan Tagihan',
  BILL_PAYMENT: 'Pembayaran Tagihan Santri',
  BILL_WAIVER: 'Potongan Tagihan',
  BILL_WRITEOFF: 'Penghapusan Piutang',
  SAVINGS_DEPOSIT: 'Setoran Tabungan Santri',
  SAVINGS_WITHDRAWAL: 'Penarikan Tabungan Santri',
  ADMISSION_IMPORT: 'Penerimaan Pendaftaran PPDB',
  PAYROLL_IMPORT: 'Pembayaran Gaji Pegawai',
  MANUAL_ADJUSTMENT: 'Penyesuaian Kas Manual',
  REVERSAL: 'Koreksi / Jurnal Balik',
}

export function buildCashFlowReport(input: {
  fromDate: Date
  toDate: Date
  fundId: string | null
  openingCashCents: bigint
  rows: readonly RawCashFlowAggregate[]
}): CashFlowReport {
  const operatingBuckets = new Map<string, CashFlowItem>()
  const financingBuckets = new Map<string, CashFlowItem>()
  const adjustmentBuckets = new Map<string, CashFlowItem>()

  const pushBucket = (
    target: Map<string, CashFlowItem>,
    code: string,
    label: string,
    amountCents: bigint,
  ) => {
    const existing = target.get(code)
    if (existing) {
      existing.amountCents += amountCents
    } else {
      target.set(code, { code, label, amountCents })
    }
  }

  for (const row of input.rows) {
    if (row.netCents === 0n) continue
    const code = row.categoryCode ?? row.effectiveSourceType
    const label = row.categoryName ?? SOURCE_LABELS[row.effectiveSourceType]

    if (
      row.effectiveSourceType === 'SAVINGS_DEPOSIT' ||
      row.effectiveSourceType === 'SAVINGS_WITHDRAWAL'
    ) {
      pushBucket(
        financingBuckets,
        row.effectiveSourceType,
        SOURCE_LABELS[row.effectiveSourceType],
        row.netCents,
      )
    } else if (
      row.effectiveSourceType === 'OPENING_BALANCE' ||
      row.effectiveSourceType === 'CASH_TRANSFER' ||
      row.effectiveSourceType === 'FUND_TRANSFER'
    ) {
      pushBucket(
        adjustmentBuckets,
        row.effectiveSourceType,
        SOURCE_LABELS[row.effectiveSourceType],
        row.netCents,
      )
    } else {
      const key = `${row.effectiveSourceType}:${code}`
      pushBucket(operatingBuckets, key, label, row.netCents)
    }
  }

  const filterNonZero = (map: Map<string, CashFlowItem>) =>
    [...map.values()].filter((item) => item.amountCents !== 0n)

  const operatingItems = filterNonZero(operatingBuckets)
  const investingItems: CashFlowItem[] = []
  const financingItems = filterNonZero(financingBuckets)
  const adjustmentItems = filterNonZero(adjustmentBuckets)

  const netOperatingCents = sumCents(operatingItems.map((i) => i.amountCents))
  const netInvestingCents = 0n
  const netFinancingCents = sumCents(financingItems.map((i) => i.amountCents))
  const netAdjustmentsCents = sumCents(
    adjustmentItems.map((i) => i.amountCents),
  )
  const netCashChangeCents =
    netOperatingCents +
    netInvestingCents +
    netFinancingCents +
    netAdjustmentsCents
  const endingCashCents = input.openingCashCents + netCashChangeCents

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    fundId: input.fundId,
    openingCashCents: input.openingCashCents,
    operatingItems,
    investingItems,
    financingItems,
    adjustmentItems,
    netOperatingCents,
    netInvestingCents,
    netFinancingCents,
    netAdjustmentsCents,
    netCashChangeCents,
    endingCashCents,
    isReconciled:
      input.openingCashCents + netCashChangeCents === endingCashCents,
  }
}
