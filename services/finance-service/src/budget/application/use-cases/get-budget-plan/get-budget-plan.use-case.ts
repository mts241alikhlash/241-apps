import { Injectable, NotFoundException } from '@nestjs/common'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'

@Injectable()
export class GetBudgetPlanUseCase {
  constructor(private readonly budgetPlans: IBudgetPlanRepository) {}

  async execute(id: string): Promise<BudgetPlanRecord> {
    const plan = await this.budgetPlans.findById(id)
    if (!plan) {
      throw new NotFoundException('Budget plan not found')
    }
    return plan
  }
}
