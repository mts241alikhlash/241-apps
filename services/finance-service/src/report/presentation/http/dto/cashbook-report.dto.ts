import { ApiProperty } from '@nestjs/swagger'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  CATEGORY_DIRECTIONS,
  type CategoryDirection,
  CATEGORY_SCOPES,
  type CategoryScope,
  FUND_KINDS,
  type FundKind,
  FUND_RESTRICTIONS,
  type FundRestriction,
  JOURNAL_SOURCE_TYPES,
  type JournalSourceType,
  JOURNAL_STATUSES,
  type JournalStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  CashbookEntry,
  CashbookReport,
  FundCashbookCategoryBreakdown,
  FundCashbookHeader,
  FundCashbookReport,
} from '../../../domain/entities/report.entity.js'

export class CashbookEntryDto {
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ example: 'KM-202612-0001' }) entryNumber!: string
  @ApiProperty({ example: '2026-12-02' }) entryDate!: string
  @ApiProperty({ enum: JOURNAL_SOURCE_TYPES }) sourceType!: JournalSourceType
  @ApiProperty({ enum: JOURNAL_STATUSES }) status!: JournalStatus
  @ApiProperty() description!: string
  @ApiProperty({ type: String, nullable: true }) memo!: string | null
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty() cashAccountCode!: string
  @ApiProperty() cashAccountName!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: String, nullable: true }) fundCode!: string | null
  @ApiProperty({ type: String, nullable: true }) fundName!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null
  @ApiProperty({ type: String, nullable: true }) categoryCode!: string | null
  @ApiProperty({ type: String, nullable: true }) categoryName!: string | null
  @ApiProperty({
    enum: CATEGORY_DIRECTIONS,
    nullable: true,
  })
  categoryDirection!: CategoryDirection | null
  @ApiProperty({ enum: CATEGORY_SCOPES, nullable: true })
  categoryScope!: CategoryScope | null
  @ApiProperty({ example: 500000 }) debit!: number
  @ApiProperty({ example: 0 }) credit!: number
  @ApiProperty({ example: 1500000 }) runningBalance!: number

  static fromDomain(entry: CashbookEntry): CashbookEntryDto {
    const dto = new CashbookEntryDto()
    dto.journalEntryId = entry.journalEntryId
    dto.entryNumber = entry.entryNumber
    dto.entryDate = formatWibDate(entry.entryDate)
    dto.sourceType = entry.sourceType
    dto.status = entry.status
    dto.description = entry.description
    dto.memo = entry.memo
    dto.cashAccountId = entry.cashAccountId
    dto.cashAccountCode = entry.cashAccountCode
    dto.cashAccountName = entry.cashAccountName
    dto.fundId = entry.fundId
    dto.fundCode = entry.fundCode
    dto.fundName = entry.fundName
    dto.categoryId = entry.categoryId
    dto.categoryCode = entry.categoryCode
    dto.categoryName = entry.categoryName
    dto.categoryDirection = entry.categoryDirection
    dto.categoryScope = entry.categoryScope
    dto.debit = centsToNumber(entry.debitCents)
    dto.credit = centsToNumber(entry.creditCents)
    dto.runningBalance = centsToNumber(entry.runningBalanceCents)
    return dto
  }
}

export class CashbookReportResponseDto {
  @ApiProperty({ example: '2026-12-01' }) fromDate!: string
  @ApiProperty({ example: '2026-12-31' }) toDate!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  cashAccountId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ example: 1000000 }) openingBalance!: number
  @ApiProperty({ example: 500000 }) totalDebit!: number
  @ApiProperty({ example: 200000 }) totalCredit!: number
  @ApiProperty({ example: 1300000 }) endingBalance!: number
  @ApiProperty({ type: () => [CashbookEntryDto] })
  entries!: CashbookEntryDto[]

  static fromDomain(report: CashbookReport): CashbookReportResponseDto {
    const dto = new CashbookReportResponseDto()
    dto.fromDate = formatWibDate(report.fromDate)
    dto.toDate = formatWibDate(report.toDate)
    dto.cashAccountId = report.cashAccountId
    dto.fundId = report.fundId
    dto.openingBalance = centsToNumber(report.openingBalanceCents)
    dto.totalDebit = centsToNumber(report.totalDebitCents)
    dto.totalCredit = centsToNumber(report.totalCreditCents)
    dto.endingBalance = centsToNumber(report.endingBalanceCents)
    dto.entries = report.entries.map((entry) =>
      CashbookEntryDto.fromDomain(entry),
    )
    return dto
  }
}

export class FundCashbookHeaderDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() code!: string
  @ApiProperty() name!: string
  @ApiProperty({ enum: FUND_RESTRICTIONS }) restriction!: FundRestriction
  @ApiProperty({ enum: FUND_KINDS }) kind!: FundKind

  static fromDomain(fund: FundCashbookHeader): FundCashbookHeaderDto {
    const dto = new FundCashbookHeaderDto()
    dto.id = fund.id
    dto.code = fund.code
    dto.name = fund.name
    dto.restriction = fund.restriction
    dto.kind = fund.kind
    return dto
  }
}

export class FundCashbookCategoryBreakdownDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null
  @ApiProperty({ type: String, nullable: true }) categoryCode!: string | null
  @ApiProperty() categoryName!: string
  @ApiProperty({ enum: CATEGORY_DIRECTIONS, nullable: true })
  direction!: CategoryDirection | null
  @ApiProperty({ enum: CATEGORY_SCOPES, nullable: true })
  scope!: CategoryScope | null
  @ApiProperty({ example: 500000 }) debit!: number
  @ApiProperty({ example: 0 }) credit!: number
  @ApiProperty({ example: 500000 }) net!: number

  static fromDomain(
    item: FundCashbookCategoryBreakdown,
  ): FundCashbookCategoryBreakdownDto {
    const dto = new FundCashbookCategoryBreakdownDto()
    dto.categoryId = item.categoryId
    dto.categoryCode = item.categoryCode
    dto.categoryName = item.categoryName
    dto.direction = item.direction
    dto.scope = item.scope
    dto.debit = centsToNumber(item.debitCents)
    dto.credit = centsToNumber(item.creditCents)
    dto.net = centsToNumber(item.netCents)
    return dto
  }
}

export class FundCashbookReportResponseDto {
  @ApiProperty({ example: '2026-12-01' }) fromDate!: string
  @ApiProperty({ example: '2026-12-31' }) toDate!: string
  @ApiProperty({ type: () => FundCashbookHeaderDto, nullable: true })
  fund!: FundCashbookHeaderDto | null
  @ApiProperty({ example: 2000000 }) openingBalance!: number
  @ApiProperty({ example: 500000 }) totalDebit!: number
  @ApiProperty({ example: 600000 }) totalCredit!: number
  @ApiProperty({ example: 1900000 }) endingBalance!: number
  @ApiProperty({ type: () => [FundCashbookCategoryBreakdownDto] })
  categoryBreakdown!: FundCashbookCategoryBreakdownDto[]
  @ApiProperty({ type: () => [CashbookEntryDto] })
  entries!: CashbookEntryDto[]

  static fromDomain(report: FundCashbookReport): FundCashbookReportResponseDto {
    const dto = new FundCashbookReportResponseDto()
    dto.fromDate = formatWibDate(report.fromDate)
    dto.toDate = formatWibDate(report.toDate)
    dto.fund = report.fund
      ? FundCashbookHeaderDto.fromDomain(report.fund)
      : null
    dto.openingBalance = centsToNumber(report.openingBalanceCents)
    dto.totalDebit = centsToNumber(report.totalDebitCents)
    dto.totalCredit = centsToNumber(report.totalCreditCents)
    dto.endingBalance = centsToNumber(report.endingBalanceCents)
    dto.categoryBreakdown = report.categoryBreakdown.map((item) =>
      FundCashbookCategoryBreakdownDto.fromDomain(item),
    )
    dto.entries = report.entries.map((entry) =>
      CashbookEntryDto.fromDomain(entry),
    )
    return dto
  }
}
