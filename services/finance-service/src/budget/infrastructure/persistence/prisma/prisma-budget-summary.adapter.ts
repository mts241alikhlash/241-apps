import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { summarizeActiveBudgetOutflows } from '../../../domain/policies/budget-realization.policy.js'
import {
  type ActiveBudgetSummary,
  IBudgetSummaryPort,
} from '../../../domain/repositories/budget-summary.port.js'
import { findActiveApprovedBudgetPlan } from './prisma-budget-plan.reader.js'
import { readCashRealizationFromPrisma } from './prisma-budget-realization.reader.js'

@Injectable()
export class PrismaBudgetSummaryAdapter extends IBudgetSummaryPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async getActiveSummary(asOfDate: Date): Promise<ActiveBudgetSummary> {
    const plan = await findActiveApprovedBudgetPlan(this.prisma, asOfDate)
    if (!plan) {
      return {
        activeBudgetPlanId: null,
        activeBudgetAbsorptionPercent: null,
        overBudgetCategoriesCount: 0,
      }
    }

    const aggregates = await readCashRealizationFromPrisma(
      this.prisma,
      plan.startDate,
      plan.endDate,
    )
    const summary = summarizeActiveBudgetOutflows(plan, aggregates)

    return {
      activeBudgetPlanId: plan.id,
      activeBudgetAbsorptionPercent: summary.activeBudgetAbsorptionPercent,
      overBudgetCategoriesCount: summary.overBudgetCategoriesCount,
    }
  }
}
