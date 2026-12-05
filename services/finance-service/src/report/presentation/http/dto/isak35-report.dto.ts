import { ApiProperty } from '@nestjs/swagger'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  ActivityLineRow,
  ActivityReport,
  BalanceSheetAccountRow,
  BalanceSheetReport,
  CashFlowItem,
  CashFlowReport,
  TriColumnCents,
} from '../../../domain/entities/report.entity.js'

export class TriColumnAmountDto {
  @ApiProperty({ example: 500000 }) unrestricted!: number
  @ApiProperty({ example: 300000 }) restricted!: number
  @ApiProperty({ example: 800000 }) total!: number

  static fromDomain(tri: TriColumnCents): TriColumnAmountDto {
    const dto = new TriColumnAmountDto()
    dto.unrestricted = centsToNumber(tri.unrestrictedCents)
    dto.restricted = centsToNumber(tri.restrictedCents)
    dto.total = centsToNumber(tri.totalCents)
    return dto
  }
}

export class Isak35AccountRowDto extends TriColumnAmountDto {
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ example: '4101' }) accountCode!: string
  @ApiProperty({ example: 'Pendapatan SPP' }) accountName!: string

  static override fromDomain(
    row: ActivityLineRow | BalanceSheetAccountRow,
  ): Isak35AccountRowDto {
    const dto = new Isak35AccountRowDto()
    dto.accountId = row.accountId
    dto.accountCode = row.accountCode
    dto.accountName = row.accountName
    dto.unrestricted = centsToNumber(row.unrestrictedCents)
    dto.restricted = centsToNumber(row.restrictedCents)
    dto.total = centsToNumber(row.totalCents)
    return dto
  }
}

export class ActivityReportResponseDto {
  @ApiProperty({ example: '2026-12-01' }) fromDate!: string
  @ApiProperty({ example: '2026-12-31' }) toDate!: string
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  revenues!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  contraRevenues!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  expenses!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => TriColumnAmountDto })
  totalRevenue!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  totalContraRevenue!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  netRevenue!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  totalExpense!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  surplusDeficit!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  netAssetReclassification!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  netAssetOtherChanges!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  changeInNetAssets!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  beginningNetAssets!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  endingNetAssets!: TriColumnAmountDto

  static fromDomain(report: ActivityReport): ActivityReportResponseDto {
    const dto = new ActivityReportResponseDto()
    dto.fromDate = formatWibDate(report.fromDate)
    dto.toDate = formatWibDate(report.toDate)
    dto.revenues = report.revenues.map((r) => Isak35AccountRowDto.fromDomain(r))
    dto.contraRevenues = report.contraRevenues.map((r) =>
      Isak35AccountRowDto.fromDomain(r),
    )
    dto.expenses = report.expenses.map((r) => Isak35AccountRowDto.fromDomain(r))
    dto.totalRevenue = TriColumnAmountDto.fromDomain(report.totalRevenue)
    dto.totalContraRevenue = TriColumnAmountDto.fromDomain(
      report.totalContraRevenue,
    )
    dto.netRevenue = TriColumnAmountDto.fromDomain(report.netRevenue)
    dto.totalExpense = TriColumnAmountDto.fromDomain(report.totalExpense)
    dto.surplusDeficit = TriColumnAmountDto.fromDomain(report.surplusDeficit)
    dto.netAssetReclassification = TriColumnAmountDto.fromDomain(
      report.netAssetReclassification,
    )
    dto.netAssetOtherChanges = TriColumnAmountDto.fromDomain(
      report.netAssetOtherChanges,
    )
    dto.changeInNetAssets = TriColumnAmountDto.fromDomain(
      report.changeInNetAssets,
    )
    dto.beginningNetAssets = TriColumnAmountDto.fromDomain(
      report.beginningNetAssets,
    )
    dto.endingNetAssets = TriColumnAmountDto.fromDomain(report.endingNetAssets)
    return dto
  }
}

export class BalanceSheetTotalsDto {
  @ApiProperty({ type: () => TriColumnAmountDto })
  assets!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  liabilities!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  netAssets!: TriColumnAmountDto
  @ApiProperty({ type: () => TriColumnAmountDto })
  liabilitiesAndNetAssets!: TriColumnAmountDto

  static fromDomain(
    totals: BalanceSheetReport['totals'],
  ): BalanceSheetTotalsDto {
    const dto = new BalanceSheetTotalsDto()
    dto.assets = TriColumnAmountDto.fromDomain(totals.assets)
    dto.liabilities = TriColumnAmountDto.fromDomain(totals.liabilities)
    dto.netAssets = TriColumnAmountDto.fromDomain(totals.netAssets)
    dto.liabilitiesAndNetAssets = TriColumnAmountDto.fromDomain(
      totals.liabilitiesAndNetAssets,
    )
    return dto
  }
}

export class BalanceSheetReportResponseDto {
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  assetItems!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  liabilityItems!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => [Isak35AccountRowDto] })
  netAssetItems!: Isak35AccountRowDto[]
  @ApiProperty({ type: () => TriColumnAmountDto })
  accumulatedSurplus!: TriColumnAmountDto
  @ApiProperty({ type: () => BalanceSheetTotalsDto })
  totals!: BalanceSheetTotalsDto
  @ApiProperty() isBalanced!: boolean

  static fromDomain(report: BalanceSheetReport): BalanceSheetReportResponseDto {
    const dto = new BalanceSheetReportResponseDto()
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.assetItems = report.assetItems.map((r) =>
      Isak35AccountRowDto.fromDomain(r),
    )
    dto.liabilityItems = report.liabilityItems.map((r) =>
      Isak35AccountRowDto.fromDomain(r),
    )
    dto.netAssetItems = report.netAssetItems.map((r) =>
      Isak35AccountRowDto.fromDomain(r),
    )
    dto.accumulatedSurplus = TriColumnAmountDto.fromDomain(
      report.accumulatedSurplus,
    )
    dto.totals = BalanceSheetTotalsDto.fromDomain(report.totals)
    dto.isBalanced = report.isBalanced
    return dto
  }
}

export class CashFlowItemDto {
  @ApiProperty() code!: string
  @ApiProperty() label!: string
  @ApiProperty({ example: 500000 }) amount!: number

  static fromDomain(item: CashFlowItem): CashFlowItemDto {
    const dto = new CashFlowItemDto()
    dto.code = item.code
    dto.label = item.label
    dto.amount = centsToNumber(item.amountCents)
    return dto
  }
}

export class CashFlowReportResponseDto {
  @ApiProperty({ example: '2026-12-01' }) fromDate!: string
  @ApiProperty({ example: '2026-12-31' }) toDate!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ example: 0 }) openingCash!: number
  @ApiProperty({ type: () => [CashFlowItemDto] })
  operatingItems!: CashFlowItemDto[]
  @ApiProperty({ type: () => [CashFlowItemDto] })
  investingItems!: CashFlowItemDto[]
  @ApiProperty({ type: () => [CashFlowItemDto] })
  financingItems!: CashFlowItemDto[]
  @ApiProperty({ type: () => [CashFlowItemDto] })
  adjustmentItems!: CashFlowItemDto[]
  @ApiProperty({ example: 600000 }) netOperating!: number
  @ApiProperty({ example: 0 }) netInvesting!: number
  @ApiProperty({ example: 0 }) netFinancing!: number
  @ApiProperty({ example: 3500000 }) netAdjustments!: number
  @ApiProperty({ example: 4100000 }) netCashChange!: number
  @ApiProperty({ example: 4100000 }) endingCash!: number
  @ApiProperty() isReconciled!: boolean

  static fromDomain(report: CashFlowReport): CashFlowReportResponseDto {
    const dto = new CashFlowReportResponseDto()
    dto.fromDate = formatWibDate(report.fromDate)
    dto.toDate = formatWibDate(report.toDate)
    dto.fundId = report.fundId
    dto.openingCash = centsToNumber(report.openingCashCents)
    dto.operatingItems = report.operatingItems.map((i) =>
      CashFlowItemDto.fromDomain(i),
    )
    dto.investingItems = report.investingItems.map((i) =>
      CashFlowItemDto.fromDomain(i),
    )
    dto.financingItems = report.financingItems.map((i) =>
      CashFlowItemDto.fromDomain(i),
    )
    dto.adjustmentItems = report.adjustmentItems.map((i) =>
      CashFlowItemDto.fromDomain(i),
    )
    dto.netOperating = centsToNumber(report.netOperatingCents)
    dto.netInvesting = centsToNumber(report.netInvestingCents)
    dto.netFinancing = centsToNumber(report.netFinancingCents)
    dto.netAdjustments = centsToNumber(report.netAdjustmentsCents)
    dto.netCashChange = centsToNumber(report.netCashChangeCents)
    dto.endingCash = centsToNumber(report.endingCashCents)
    dto.isReconciled = report.isReconciled
    return dto
  }
}
