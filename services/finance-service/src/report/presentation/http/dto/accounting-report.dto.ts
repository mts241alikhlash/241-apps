import { ApiProperty } from '@nestjs/swagger'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  ACCOUNT_TYPES,
  type AccountType,
  JOURNAL_SOURCE_TYPES,
  type JournalSourceType,
  JOURNAL_STATUSES,
  type JournalStatus,
  NORMAL_BALANCES,
  type NormalBalance,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  GeneralLedgerAccount,
  GeneralLedgerEntry,
  GeneralLedgerReport,
  TrialBalanceReport,
  TrialBalanceRow,
} from '../../../domain/entities/report.entity.js'

export class GeneralLedgerEntryDto {
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ example: 'JU-202612-0001' }) entryNumber!: string
  @ApiProperty({ example: '2026-12-08' }) entryDate!: string
  @ApiProperty({ enum: JOURNAL_SOURCE_TYPES }) sourceType!: JournalSourceType
  @ApiProperty({ enum: JOURNAL_STATUSES }) status!: JournalStatus
  @ApiProperty() description!: string
  @ApiProperty({ type: String, nullable: true }) memo!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: String, nullable: true }) fundCode!: string | null
  @ApiProperty({ type: String, nullable: true }) fundName!: string | null
  @ApiProperty({ example: 50000 }) debit!: number
  @ApiProperty({ example: 0 }) credit!: number
  @ApiProperty({ example: 50000 }) runningBalance!: number

  static fromDomain(entry: GeneralLedgerEntry): GeneralLedgerEntryDto {
    const dto = new GeneralLedgerEntryDto()
    dto.journalEntryId = entry.journalEntryId
    dto.entryNumber = entry.entryNumber
    dto.entryDate = formatWibDate(entry.entryDate)
    dto.sourceType = entry.sourceType
    dto.status = entry.status
    dto.description = entry.description
    dto.memo = entry.memo
    dto.fundId = entry.fundId
    dto.fundCode = entry.fundCode
    dto.fundName = entry.fundName
    dto.debit = centsToNumber(entry.debitCents)
    dto.credit = centsToNumber(entry.creditCents)
    dto.runningBalance = centsToNumber(entry.runningBalanceCents)
    return dto
  }
}

export class GeneralLedgerAccountDto {
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ example: '1101' }) accountCode!: string
  @ApiProperty({ example: 'Kas Tunai Bendahara' }) accountName!: string
  @ApiProperty({ enum: ACCOUNT_TYPES }) accountType!: AccountType
  @ApiProperty({ enum: NORMAL_BALANCES }) normalBalance!: NormalBalance
  @ApiProperty({ example: 0 }) openingBalance!: number
  @ApiProperty({ example: 500000 }) totalDebit!: number
  @ApiProperty({ example: 200000 }) totalCredit!: number
  @ApiProperty({ example: 300000 }) endingBalance!: number
  @ApiProperty({ type: () => [GeneralLedgerEntryDto] })
  entries!: GeneralLedgerEntryDto[]

  static fromDomain(account: GeneralLedgerAccount): GeneralLedgerAccountDto {
    const dto = new GeneralLedgerAccountDto()
    dto.accountId = account.accountId
    dto.accountCode = account.accountCode
    dto.accountName = account.accountName
    dto.accountType = account.accountType
    dto.normalBalance = account.normalBalance
    dto.openingBalance = centsToNumber(account.openingBalanceCents)
    dto.totalDebit = centsToNumber(account.totalDebitCents)
    dto.totalCredit = centsToNumber(account.totalCreditCents)
    dto.endingBalance = centsToNumber(account.endingBalanceCents)
    dto.entries = account.entries.map((entry) =>
      GeneralLedgerEntryDto.fromDomain(entry),
    )
    return dto
  }
}

export class GeneralLedgerReportResponseDto {
  @ApiProperty({ example: '2026-12-01' }) fromDate!: string
  @ApiProperty({ example: '2026-12-31' }) toDate!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  accountId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: () => [GeneralLedgerAccountDto] })
  accounts!: GeneralLedgerAccountDto[]

  static fromDomain(
    report: GeneralLedgerReport,
  ): GeneralLedgerReportResponseDto {
    const dto = new GeneralLedgerReportResponseDto()
    dto.fromDate = formatWibDate(report.fromDate)
    dto.toDate = formatWibDate(report.toDate)
    dto.accountId = report.accountId
    dto.fundId = report.fundId
    dto.accounts = report.accounts.map((account) =>
      GeneralLedgerAccountDto.fromDomain(account),
    )
    return dto
  }
}

export class TrialBalanceRowDto {
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ example: '1101' }) accountCode!: string
  @ApiProperty({ example: 'Kas Tunai Bendahara' }) accountName!: string
  @ApiProperty({ enum: ACCOUNT_TYPES }) accountType!: AccountType
  @ApiProperty({ enum: NORMAL_BALANCES }) normalBalance!: NormalBalance
  @ApiProperty({ example: 0 }) openingDebit!: number
  @ApiProperty({ example: 0 }) openingCredit!: number
  @ApiProperty({ example: 500000 }) periodDebit!: number
  @ApiProperty({ example: 200000 }) periodCredit!: number
  @ApiProperty({ example: 300000 }) endingDebit!: number
  @ApiProperty({ example: 0 }) endingCredit!: number

  static fromDomain(row: TrialBalanceRow): TrialBalanceRowDto {
    const dto = new TrialBalanceRowDto()
    dto.accountId = row.accountId
    dto.accountCode = row.accountCode
    dto.accountName = row.accountName
    dto.accountType = row.accountType
    dto.normalBalance = row.normalBalance
    dto.openingDebit = centsToNumber(row.openingDebitCents)
    dto.openingCredit = centsToNumber(row.openingCreditCents)
    dto.periodDebit = centsToNumber(row.periodDebitCents)
    dto.periodCredit = centsToNumber(row.periodCreditCents)
    dto.endingDebit = centsToNumber(row.endingDebitCents)
    dto.endingCredit = centsToNumber(row.endingCreditCents)
    return dto
  }
}

export class TrialBalanceReportResponseDto {
  @ApiProperty({ type: String, nullable: true, example: '2026-12-01' })
  fromDate!: string | null
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: () => [TrialBalanceRowDto] })
  rows!: TrialBalanceRowDto[]
  @ApiProperty({ example: 0 }) totalOpeningDebit!: number
  @ApiProperty({ example: 0 }) totalOpeningCredit!: number
  @ApiProperty({ example: 1500000 }) totalPeriodDebit!: number
  @ApiProperty({ example: 1500000 }) totalPeriodCredit!: number
  @ApiProperty({ example: 1500000 }) totalDebit!: number
  @ApiProperty({ example: 1500000 }) totalCredit!: number
  @ApiProperty() isBalanced!: boolean

  static fromDomain(report: TrialBalanceReport): TrialBalanceReportResponseDto {
    const dto = new TrialBalanceReportResponseDto()
    dto.fromDate = report.fromDate ? formatWibDate(report.fromDate) : null
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.fundId = report.fundId
    dto.rows = report.rows.map((row) => TrialBalanceRowDto.fromDomain(row))
    dto.totalOpeningDebit = centsToNumber(report.totalOpeningDebitCents)
    dto.totalOpeningCredit = centsToNumber(report.totalOpeningCreditCents)
    dto.totalPeriodDebit = centsToNumber(report.totalPeriodDebitCents)
    dto.totalPeriodCredit = centsToNumber(report.totalPeriodCreditCents)
    dto.totalDebit = centsToNumber(report.totalDebitCents)
    dto.totalCredit = centsToNumber(report.totalCreditCents)
    dto.isBalanced = report.isBalanced
    return dto
  }
}
