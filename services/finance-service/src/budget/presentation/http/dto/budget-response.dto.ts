import { ApiProperty } from '@nestjs/swagger'
import {
  BUDGET_PLAN_STATUSES,
  type BudgetPlanStatus,
  CATEGORY_DIRECTIONS,
  type CategoryDirection,
} from '../../../../shared/domain/enums.js'
import {
  centsToNumber,
  sumCents,
} from '../../../../shared/domain/money.policy.js'
import type {
  BudgetLineRecord,
  BudgetPlanRecord,
  BudgetRealizationLine,
  BudgetRealizationReport,
  BudgetRealizationTotals,
} from '../../../domain/entities/budget.entity.js'

export class BudgetLineResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) budgetPlanId!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ example: 'SPP' }) fundCode!: string
  @ApiProperty({ example: 'SPP & Operasional' }) fundName!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ example: 'OPERASIONAL_UTILITAS' }) categoryCode!: string
  @ApiProperty({ example: 'Listrik & Internet' }) categoryName!: string
  @ApiProperty({ enum: CATEGORY_DIRECTIONS }) direction!: CategoryDirection
  @ApiProperty({ example: 1500000 }) plannedAmount!: number
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(line: BudgetLineRecord): BudgetLineResponseDto {
    const dto = new BudgetLineResponseDto()
    dto.id = line.id
    dto.budgetPlanId = line.budgetPlanId
    dto.fundId = line.fundId
    dto.fundCode = line.fundCode
    dto.fundName = line.fundName
    dto.categoryId = line.categoryId
    dto.categoryCode = line.categoryCode
    dto.categoryName = line.categoryName
    dto.direction = line.categoryDirection
    dto.plannedAmount = centsToNumber(line.plannedAmountCents)
    dto.note = line.note
    dto.createdAt = line.createdAt.toISOString()
    dto.updatedAt = line.updatedAt.toISOString()
    return dto
  }
}

export class BudgetPlanResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) academicYearId!: string
  @ApiProperty({ example: 'RAPBM Tahun Ajaran 2026/2027' }) name!: string
  @ApiProperty({ format: 'date-time' }) startDate!: string
  @ApiProperty({ format: 'date-time' }) endDate!: string
  @ApiProperty({ example: 1 }) version!: number
  @ApiProperty({ enum: BUDGET_PLAN_STATUSES }) status!: BudgetPlanStatus
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  approvedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  approvedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  createdBy!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ example: 1500000 }) totalPlannedInflow!: number
  @ApiProperty({ example: 300000 }) totalPlannedOutflow!: number
  @ApiProperty({ type: () => [BudgetLineResponseDto] })
  lines!: BudgetLineResponseDto[]

  static fromDomain(plan: BudgetPlanRecord): BudgetPlanResponseDto {
    const dto = new BudgetPlanResponseDto()
    dto.id = plan.id
    dto.academicYearId = plan.academicYearId
    dto.name = plan.name
    dto.startDate = plan.startDate.toISOString()
    dto.endDate = plan.endDate.toISOString()
    dto.version = plan.version
    dto.status = plan.status
    dto.approvedBy = plan.approvedBy
    dto.approvedAt = plan.approvedAt ? plan.approvedAt.toISOString() : null
    dto.createdBy = plan.createdBy
    dto.createdAt = plan.createdAt.toISOString()
    dto.updatedAt = plan.updatedAt.toISOString()
    dto.totalPlannedInflow = centsToNumber(
      sumCents(
        plan.lines
          .filter((line) => line.categoryDirection === 'INFLOW')
          .map((line) => line.plannedAmountCents),
      ),
    )
    dto.totalPlannedOutflow = centsToNumber(
      sumCents(
        plan.lines
          .filter((line) => line.categoryDirection === 'OUTFLOW')
          .map((line) => line.plannedAmountCents),
      ),
    )
    dto.lines = plan.lines.map((line) => BudgetLineResponseDto.fromDomain(line))
    return dto
  }
}

export class BudgetRealizationLineResponseDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  lineId!: string | null
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ example: 'PPDB' }) fundCode!: string
  @ApiProperty({ example: 'PPDB' }) fundName!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ example: 'PPDB_DAFTAR_ULANG' }) categoryCode!: string
  @ApiProperty({ example: 'Daftar Ulang PPDB' }) categoryName!: string
  @ApiProperty({ enum: CATEGORY_DIRECTIONS }) direction!: CategoryDirection
  @ApiProperty({ example: 1500000 }) plannedAmount!: number
  @ApiProperty({ example: 300000 }) realizedAmount!: number
  @ApiProperty({ example: 1200000 }) remainingAmount!: number
  @ApiProperty({ type: Number, example: 20, nullable: true })
  absorptionPercent!: number | null
  @ApiProperty() isOverBudget!: boolean
  @ApiProperty() isBudgeted!: boolean
  @ApiProperty({ type: String, nullable: true }) note!: string | null

  static fromDomain(
    line: BudgetRealizationLine,
  ): BudgetRealizationLineResponseDto {
    const dto = new BudgetRealizationLineResponseDto()
    dto.lineId = line.lineId
    dto.fundId = line.fundId
    dto.fundCode = line.fundCode
    dto.fundName = line.fundName
    dto.categoryId = line.categoryId
    dto.categoryCode = line.categoryCode
    dto.categoryName = line.categoryName
    dto.direction = line.direction
    dto.plannedAmount = centsToNumber(line.plannedAmountCents)
    dto.realizedAmount = centsToNumber(line.realizedAmountCents)
    dto.remainingAmount = centsToNumber(line.remainingAmountCents)
    dto.absorptionPercent = line.absorptionPercent
    dto.isOverBudget = line.isOverBudget
    dto.isBudgeted = line.isBudgeted
    dto.note = line.note
    return dto
  }
}

export class BudgetRealizationTotalsResponseDto {
  @ApiProperty({ example: 1500000 }) plannedInflow!: number
  @ApiProperty({ example: 300000 }) realizedInflow!: number
  @ApiProperty({ example: 0 }) unbudgetedInflow!: number
  @ApiProperty({ example: 300000 }) totalInflowRealized!: number
  @ApiProperty({ type: Number, example: 20, nullable: true })
  inflowRealizationPercent!: number | null
  @ApiProperty({ example: 300000 }) plannedOutflow!: number
  @ApiProperty({ example: 150000 }) realizedOutflow!: number
  @ApiProperty({ example: 0 }) unbudgetedOutflow!: number
  @ApiProperty({ example: 150000 }) totalOutflowRealized!: number
  @ApiProperty({ type: Number, example: 50, nullable: true })
  outflowAbsorptionPercent!: number | null
  @ApiProperty({ example: 0 }) overBudgetCategoriesCount!: number

  static fromDomain(
    totals: BudgetRealizationTotals,
  ): BudgetRealizationTotalsResponseDto {
    const dto = new BudgetRealizationTotalsResponseDto()
    dto.plannedInflow = centsToNumber(totals.plannedInflowCents)
    dto.realizedInflow = centsToNumber(totals.realizedInflowCents)
    dto.unbudgetedInflow = centsToNumber(totals.unbudgetedInflowCents)
    dto.totalInflowRealized = centsToNumber(totals.totalInflowRealizedCents)
    dto.inflowRealizationPercent = totals.inflowRealizationPercent
    dto.plannedOutflow = centsToNumber(totals.plannedOutflowCents)
    dto.realizedOutflow = centsToNumber(totals.realizedOutflowCents)
    dto.unbudgetedOutflow = centsToNumber(totals.unbudgetedOutflowCents)
    dto.totalOutflowRealized = centsToNumber(totals.totalOutflowRealizedCents)
    dto.outflowAbsorptionPercent = totals.outflowAbsorptionPercent
    dto.overBudgetCategoriesCount = totals.overBudgetCategoriesCount
    return dto
  }
}

export class BudgetRealizationResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) academicYearId!: string
  @ApiProperty({ example: 'RAPBM Tahun Ajaran 2026/2027' }) name!: string
  @ApiProperty({ format: 'date-time' }) startDate!: string
  @ApiProperty({ format: 'date-time' }) endDate!: string
  @ApiProperty({ example: 1 }) version!: number
  @ApiProperty({ enum: BUDGET_PLAN_STATUSES }) status!: BudgetPlanStatus
  @ApiProperty({ type: () => [BudgetRealizationLineResponseDto] })
  lines!: BudgetRealizationLineResponseDto[]
  @ApiProperty({ type: () => [BudgetRealizationLineResponseDto] })
  unbudgetedLines!: BudgetRealizationLineResponseDto[]
  @ApiProperty({ type: () => BudgetRealizationTotalsResponseDto })
  totals!: BudgetRealizationTotalsResponseDto

  static fromDomain(
    report: BudgetRealizationReport,
  ): BudgetRealizationResponseDto {
    const dto = new BudgetRealizationResponseDto()
    dto.id = report.plan.id
    dto.academicYearId = report.plan.academicYearId
    dto.name = report.plan.name
    dto.startDate = report.plan.startDate.toISOString()
    dto.endDate = report.plan.endDate.toISOString()
    dto.version = report.plan.version
    dto.status = report.plan.status
    dto.lines = report.lines.map((line) =>
      BudgetRealizationLineResponseDto.fromDomain(line),
    )
    dto.unbudgetedLines = report.unbudgetedLines.map((line) =>
      BudgetRealizationLineResponseDto.fromDomain(line),
    )
    dto.totals = BudgetRealizationTotalsResponseDto.fromDomain(report.totals)
    return dto
  }
}
