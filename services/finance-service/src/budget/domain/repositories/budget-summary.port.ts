export interface ActiveBudgetSummary {
  activeBudgetPlanId: string | null
  activeBudgetAbsorptionPercent: number | null
  overBudgetCategoriesCount: number
}

export abstract class IBudgetSummaryPort {
  abstract getActiveSummary(asOfDate: Date): Promise<ActiveBudgetSummary>
}
