import { Injectable } from '@nestjs/common'
import type { BudgetPlanStatus } from '../../../../shared/domain/enums.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'

export interface ListBudgetPlansInput {
  academicYearId?: string
  status?: BudgetPlanStatus
}

@Injectable()
export class ListBudgetPlansUseCase {
  constructor(private readonly budgetPlans: IBudgetPlanRepository) {}

  async execute(input: ListBudgetPlansInput): Promise<BudgetPlanRecord[]> {
    return this.budgetPlans.findAll({
      academicYearId: input.academicYearId,
      status: input.status,
    })
  }
}
