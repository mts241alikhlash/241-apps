import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import { assertApprovableBudgetPlan } from '../../../domain/policies/budget.policy.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'

export interface ApproveBudgetPlanInput {
  id: string
  actorId: string
}

@Injectable()
export class ApproveBudgetPlanUseCase {
  private readonly logger = new Logger(ApproveBudgetPlanUseCase.name)

  constructor(
    private readonly budgetPlans: IBudgetPlanRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: ApproveBudgetPlanInput): Promise<BudgetPlanRecord> {
    const approved = await this.budgetPlans.withTransaction(async (tx) => {
      const initial = await this.budgetPlans.findById(input.id, tx)
      if (!initial) {
        throw new NotFoundException('Budget plan not found')
      }

      await this.budgetPlans.acquireAcademicYearLock(initial.academicYearId, tx)

      const plan = await this.budgetPlans.findById(input.id, tx)
      if (!plan) {
        throw new NotFoundException('Budget plan not found')
      }
      assertApprovableBudgetPlan(plan)

      await this.budgetPlans.supersedeApprovedForYear(plan.academicYearId, tx)
      return this.budgetPlans.markApproved(
        plan.id,
        input.actorId,
        new Date(),
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-budgets.approve',
      resource: 'finance-budgets',
      resourceId: approved.id,
      metadata: {
        academicYearId: approved.academicYearId,
        version: approved.version,
        name: approved.name,
        startDate: formatWibDate(approved.startDate),
        endDate: formatWibDate(approved.endDate),
      },
    })

    return approved
  }
}
