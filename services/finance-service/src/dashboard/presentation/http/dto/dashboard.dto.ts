import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'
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
  DashboardFundItem,
  DashboardMonthlyPoint,
  DashboardSummary,
} from '../../../domain/entities/dashboard.entity.js'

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

export class DashboardResponseDto {
  @ApiProperty({ example: 4100000 }) totalCashBalance!: number
  @ApiProperty({ example: 4100000 }) totalFundCashBalance!: number
  @ApiProperty({ example: 2 }) pendingApprovalCount!: number
  @ApiProperty({ example: 1500000 }) totalReceivables!: number
  @ApiProperty({ example: 300000 }) overdueReceivables!: number
  @ApiProperty({ example: 450000 }) totalSavingsLiability!: number
  @ApiProperty({ type: Number, example: 42.5, nullable: true })
  activeBudgetAbsorptionPercent!: number | null
  @ApiProperty({ example: 0 }) overBudgetCategoriesCount!: number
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
    dto.totalSavingsLiability = centsToNumber(
      summary.totalSavingsLiabilityCents,
    )
    dto.activeBudgetAbsorptionPercent = summary.activeBudgetAbsorptionPercent
    dto.overBudgetCategoriesCount = summary.overBudgetCategoriesCount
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
