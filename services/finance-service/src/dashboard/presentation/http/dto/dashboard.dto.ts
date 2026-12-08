import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsDateString,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator'
import {
  CASH_ACCOUNT_TYPES,
  type CashAccountType,
  FUND_KINDS,
  type FundKind,
  FUND_RESTRICTIONS,
  type FundRestriction,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  DashboardCashAccountItem,
  DashboardClassActivityRecap,
  DashboardDailyReceipts,
  DashboardFundItem,
  DashboardMonthlyPoint,
  DashboardSummary,
} from '../../../domain/entities/dashboard.entity.js'

const ACADEMIC_YEAR_FILTER_REGEX =
  /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

export class DashboardQueryDto {
  @ApiPropertyOptional({ example: 2026, minimum: 2000, maximum: 2100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiPropertyOptional({ example: 12, minimum: 1, maximum: 24, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  months?: number

  @ApiPropertyOptional({ example: '2026-12-07' })
  @IsOptional()
  @IsDateString()
  date?: string

  @ApiPropertyOptional({
    example: 'ALL',
    description: 'Academic year UUID or ALL for all academic years',
  })
  @IsOptional()
  @Matches(ACADEMIC_YEAR_FILTER_REGEX)
  academicYearId?: string
}

export class DashboardCashAccountDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KAS_TUNAI' }) code!: string
  @ApiProperty({ example: 'Kas Tunai Bendahara' }) name!: string
  @ApiProperty({ enum: CASH_ACCOUNT_TYPES }) type!: CashAccountType
  @ApiProperty() isDefault!: boolean
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 1500000 }) balance!: number

  static fromDomain(item: DashboardCashAccountItem): DashboardCashAccountDto {
    const dto = new DashboardCashAccountDto()
    dto.id = item.id
    dto.code = item.code
    dto.name = item.name
    dto.type = item.type
    dto.isDefault = item.isDefault
    dto.isActive = item.isActive
    dto.balance = centsToNumber(item.balanceCents)
    return dto
  }
}

export class DashboardFundDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'SPP' }) code!: string
  @ApiProperty({ example: 'SPP & Operasional' }) name!: string
  @ApiProperty({ enum: FUND_RESTRICTIONS }) restriction!: FundRestriction
  @ApiProperty({ enum: FUND_KINDS }) kind!: FundKind
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 950000 }) cashBalance!: number

  static fromDomain(item: DashboardFundItem): DashboardFundDto {
    const dto = new DashboardFundDto()
    dto.id = item.id
    dto.code = item.code
    dto.name = item.name
    dto.restriction = item.restriction
    dto.kind = item.kind
    dto.isActive = item.isActive
    dto.cashBalance = centsToNumber(item.cashBalanceCents)
    return dto
  }
}

export class DashboardMonthlyPointDto {
  @ApiProperty({ example: '2026-12' }) month!: string
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty({ example: 12 }) monthNumber!: number
  @ApiProperty({ example: 500000 }) inflow!: number
  @ApiProperty({ example: 200000 }) outflow!: number
  @ApiProperty({ example: 300000 }) net!: number

  static fromDomain(point: DashboardMonthlyPoint): DashboardMonthlyPointDto {
    const dto = new DashboardMonthlyPointDto()
    dto.month = point.month
    dto.year = point.year
    dto.monthNumber = point.monthNumber
    dto.inflow = centsToNumber(point.inflowCents)
    dto.outflow = centsToNumber(point.outflowCents)
    dto.net = centsToNumber(point.netCents)
    return dto
  }
}

export class DashboardDailyReceiptsDto {
  @ApiProperty({ example: '2026-12-07' }) date!: string
  @ApiProperty({ example: 300000 }) spp!: number
  @ApiProperty({ example: 900000 }) ppdb!: number
  @ApiProperty({ example: 150000 }) savings!: number
  @ApiProperty({ example: 250000 }) other!: number
  @ApiProperty({ example: 1600000 }) total!: number

  static fromDomain(daily: DashboardDailyReceipts): DashboardDailyReceiptsDto {
    const dto = new DashboardDailyReceiptsDto()
    dto.date = daily.date
    dto.spp = centsToNumber(daily.sppCents)
    dto.ppdb = centsToNumber(daily.ppdbCents)
    dto.savings = centsToNumber(daily.savingsCents)
    dto.other = centsToNumber(daily.otherCents)
    dto.total = centsToNumber(daily.totalCents)
    return dto
  }
}

export class DashboardClassActivityRecapDto {
  @ApiProperty({ example: 'VII-A' }) classLabel!: string
  @ApiProperty({ type: Number, nullable: true, example: 7 })
  gradeLevel!: number | null
  @ApiProperty({ format: 'uuid' }) feeTypeId!: string
  @ApiProperty({ example: 'SPP_BULANAN' }) feeTypeCode!: string
  @ApiProperty({ example: 'SPP Bulanan' }) feeTypeName!: string
  @ApiProperty({ example: 'SPP' }) fundCode!: string
  @ApiProperty({ example: 4500000 }) billedAmount!: number
  @ApiProperty({ example: 3000000 }) paidAmount!: number
  @ApiProperty({ example: 1500000 }) remainingAmount!: number
  @ApiProperty({ example: 66.67 }) progressPercent!: number
  @ApiProperty({ example: 30 }) payerCount!: number

  static fromDomain(
    item: DashboardClassActivityRecap,
  ): DashboardClassActivityRecapDto {
    const dto = new DashboardClassActivityRecapDto()
    dto.classLabel = item.classLabel
    dto.gradeLevel = item.gradeLevel
    dto.feeTypeId = item.feeTypeId
    dto.feeTypeCode = item.feeTypeCode
    dto.feeTypeName = item.feeTypeName
    dto.fundCode = item.fundCode
    dto.billedAmount = centsToNumber(item.billedAmountCents)
    dto.paidAmount = centsToNumber(item.paidAmountCents)
    dto.remainingAmount = centsToNumber(item.remainingAmountCents)
    dto.progressPercent = item.progressPercent
    dto.payerCount = item.payerCount
    return dto
  }
}

export class DashboardResponseDto {
  @ApiProperty({ example: 4100000 }) totalCashBalance!: number
  @ApiProperty({ example: 4100000 }) totalFundCashBalance!: number
  @ApiProperty({ example: 2 }) pendingApprovalCount!: number
  @ApiProperty({ example: 1500000 }) totalReceivables!: number
  @ApiProperty({ example: 300000 }) overdueReceivables!: number
  @ApiProperty({ example: 1100000 }) activeStudentReceivables!: number
  @ApiProperty({ example: 400000 }) alumniReceivables!: number
  @ApiProperty({ example: 3 }) alumniReceivableCount!: number
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  resolvedAcademicYearId!: string | null
  @ApiProperty({ example: 450000 }) totalSavingsLiability!: number
  @ApiProperty({ type: Number, example: 42.5, nullable: true })
  activeBudgetAbsorptionPercent!: number | null
  @ApiProperty({ example: 0 }) overBudgetCategoriesCount!: number
  @ApiProperty({ type: () => DashboardDailyReceiptsDto })
  dailyReceipts!: DashboardDailyReceiptsDto
  @ApiProperty({ type: () => [DashboardClassActivityRecapDto] })
  activityRecapsByClass!: DashboardClassActivityRecapDto[]
  @ApiProperty({ type: () => [DashboardCashAccountDto] })
  cashAccounts!: DashboardCashAccountDto[]
  @ApiProperty({ type: () => [DashboardFundDto] })
  funds!: DashboardFundDto[]
  @ApiProperty({ type: () => [DashboardMonthlyPointDto] })
  monthlySeries!: DashboardMonthlyPointDto[]

  static fromDomain(summary: DashboardSummary): DashboardResponseDto {
    const dto = new DashboardResponseDto()
    dto.totalCashBalance = centsToNumber(summary.totalCashBalanceCents)
    dto.totalFundCashBalance = centsToNumber(summary.totalFundCashBalanceCents)
    dto.pendingApprovalCount = summary.pendingApprovalCount
    dto.totalReceivables = centsToNumber(summary.totalReceivablesCents)
    dto.overdueReceivables = centsToNumber(summary.overdueReceivablesCents)
    dto.activeStudentReceivables = centsToNumber(
      summary.activeStudentReceivablesCents,
    )
    dto.alumniReceivables = centsToNumber(summary.alumniReceivablesCents)
    dto.alumniReceivableCount = summary.alumniReceivableCount
    dto.resolvedAcademicYearId = summary.resolvedAcademicYearId
    dto.totalSavingsLiability = centsToNumber(
      summary.totalSavingsLiabilityCents,
    )
    dto.activeBudgetAbsorptionPercent = summary.activeBudgetAbsorptionPercent
    dto.overBudgetCategoriesCount = summary.overBudgetCategoriesCount
    dto.dailyReceipts = DashboardDailyReceiptsDto.fromDomain(
      summary.dailyReceipts,
    )
    dto.activityRecapsByClass = summary.activityRecapsByClass.map((item) =>
      DashboardClassActivityRecapDto.fromDomain(item),
    )
    dto.cashAccounts = summary.cashAccounts.map((item) =>
      DashboardCashAccountDto.fromDomain(item),
    )
    dto.funds = summary.funds.map((item) => DashboardFundDto.fromDomain(item))
    dto.monthlySeries = summary.monthlySeries.map((point) =>
      DashboardMonthlyPointDto.fromDomain(point),
    )
    return dto
  }
}
