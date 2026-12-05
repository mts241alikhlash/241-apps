import { sumCents } from '../../../shared/domain/money.policy.js'
import type {
  BudgetPlanRecord,
  BudgetRealizationLine,
  BudgetRealizationReport,
  CashRealizationAggregateRow,
} from '../entities/budget.entity.js'

export function computeAbsorptionPercent(
  realizedCents: bigint,
  plannedCents: bigint,
): number | null {
  if (plannedCents <= 0n) {
    return null
  }
  const negative = realizedCents < 0n
  const absRealized = negative ? -realizedCents : realizedCents
  const basisPoints = (absRealized * 10_000n + plannedCents / 2n) / plannedCents
  const signed = negative ? -basisPoints : basisPoints
  return Number(signed) / 100
}

function realKey(fundId: string, categoryId: string): string {
  return `${fundId}:${categoryId}`
}

export function buildBudgetRealizationReport(
  plan: BudgetPlanRecord,
  aggregates: readonly CashRealizationAggregateRow[],
): BudgetRealizationReport {
  const aggregateMap = new Map<string, CashRealizationAggregateRow>()
  for (const row of aggregates) {
    aggregateMap.set(realKey(row.fundId, row.categoryId), row)
  }

  const budgetedKeys = new Set<string>()
  const lines: BudgetRealizationLine[] = plan.lines.map((line) => {
    const key = realKey(line.fundId, line.categoryId)
    budgetedKeys.add(key)
    const agg = aggregateMap.get(key)
    const realizedAmountCents =
      line.categoryDirection === 'INFLOW'
        ? (agg?.inflowRealizedCents ?? 0n)
        : (agg?.outflowRealizedCents ?? 0n)
    const remainingAmountCents = line.plannedAmountCents - realizedAmountCents
    const isOverBudget =
      line.categoryDirection === 'OUTFLOW' &&
      realizedAmountCents > line.plannedAmountCents

    return {
      lineId: line.id,
      fundId: line.fundId,
      fundCode: line.fundCode,
      fundName: line.fundName,
      categoryId: line.categoryId,
      categoryCode: line.categoryCode,
      categoryName: line.categoryName,
      direction: line.categoryDirection,
      plannedAmountCents: line.plannedAmountCents,
      realizedAmountCents,
      remainingAmountCents,
      absorptionPercent: computeAbsorptionPercent(
        realizedAmountCents,
        line.plannedAmountCents,
      ),
      isOverBudget,
      isBudgeted: true,
      note: line.note,
    }
  })

  const unbudgetedLines: BudgetRealizationLine[] = []
  for (const agg of aggregates) {
    const key = realKey(agg.fundId, agg.categoryId)
    if (budgetedKeys.has(key)) continue
    const realizedAmountCents =
      agg.categoryDirection === 'INFLOW'
        ? agg.inflowRealizedCents
        : agg.outflowRealizedCents
    if (realizedAmountCents === 0n) continue

    unbudgetedLines.push({
      lineId: null,
      fundId: agg.fundId,
      fundCode: agg.fundCode,
      fundName: agg.fundName,
      categoryId: agg.categoryId,
      categoryCode: agg.categoryCode,
      categoryName: agg.categoryName,
      direction: agg.categoryDirection,
      plannedAmountCents: 0n,
      realizedAmountCents,
      remainingAmountCents: -realizedAmountCents,
      absorptionPercent: null,
      isOverBudget: false,
      isBudgeted: false,
      note: null,
    })
  }

  unbudgetedLines.sort(
    (a, b) =>
      a.direction.localeCompare(b.direction) ||
      a.fundCode.localeCompare(b.fundCode) ||
      a.categoryCode.localeCompare(b.categoryCode),
  )

  const inflowLines = lines.filter((line) => line.direction === 'INFLOW')
  const outflowLines = lines.filter((line) => line.direction === 'OUTFLOW')

  const plannedInflowCents = sumCents(
    inflowLines.map((line) => line.plannedAmountCents),
  )
  const realizedInflowCents = sumCents(
    inflowLines.map((line) => line.realizedAmountCents),
  )
  const unbudgetedInflowCents = sumCents(
    unbudgetedLines
      .filter((line) => line.direction === 'INFLOW')
      .map((line) => line.realizedAmountCents),
  )
  const totalInflowRealizedCents = realizedInflowCents + unbudgetedInflowCents

  const plannedOutflowCents = sumCents(
    outflowLines.map((line) => line.plannedAmountCents),
  )
  const realizedOutflowCents = sumCents(
    outflowLines.map((line) => line.realizedAmountCents),
  )
  const unbudgetedOutflowCents = sumCents(
    unbudgetedLines
      .filter((line) => line.direction === 'OUTFLOW')
      .map((line) => line.realizedAmountCents),
  )
  const totalOutflowRealizedCents =
    realizedOutflowCents + unbudgetedOutflowCents

  return {
    plan,
    lines,
    unbudgetedLines,
    totals: {
      plannedInflowCents,
      realizedInflowCents,
      unbudgetedInflowCents,
      totalInflowRealizedCents,
      inflowRealizationPercent: computeAbsorptionPercent(
        realizedInflowCents,
        plannedInflowCents,
      ),
      plannedOutflowCents,
      realizedOutflowCents,
      unbudgetedOutflowCents,
      totalOutflowRealizedCents,
      outflowAbsorptionPercent: computeAbsorptionPercent(
        realizedOutflowCents,
        plannedOutflowCents,
      ),
      overBudgetCategoriesCount: outflowLines.filter(
        (line) => line.isOverBudget,
      ).length,
    },
  }
}

export function summarizeActiveBudgetOutflows(
  plan: BudgetPlanRecord,
  aggregates: readonly CashRealizationAggregateRow[],
): {
  activeBudgetAbsorptionPercent: number | null
  overBudgetCategoriesCount: number
} {
  const report = buildBudgetRealizationReport(plan, aggregates)
  return {
    activeBudgetAbsorptionPercent: report.totals.outflowAbsorptionPercent,
    overBudgetCategoriesCount: report.totals.overBudgetCategoriesCount,
  }
}
