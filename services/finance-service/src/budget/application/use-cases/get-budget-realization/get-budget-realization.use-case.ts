import { Injectable, NotFoundException } from '@nestjs/common'
import type { BudgetRealizationReport } from '../../../domain/entities/budget.entity.js'
import { buildBudgetRealizationReport } from '../../../domain/policies/budget-realization.policy.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'

@Injectable()
export class GetBudgetRealizationUseCase {
  constructor(private readonly budgetPlans: IBudgetPlanRepository) {}

  async execute(id: string): Promise<BudgetRealizationReport> {
    const plan = await this.budgetPlans.findById(id)
    if (!plan) {
      throw new NotFoundException('Budget plan not found')
    }

    const aggregates = await this.budgetPlans.readCashRealization(
      plan.startDate,
      plan.endDate,
    )

    return buildBudgetRealizationReport(plan, aggregates)
  }
}
