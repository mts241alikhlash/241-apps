import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import { assertRevisableBudgetPlan } from '../../../domain/policies/budget.policy.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'

export interface ReviseBudgetPlanInput {
  id: string
  actorId: string
}

@Injectable()
export class ReviseBudgetPlanUseCase {
  private readonly logger = new Logger(ReviseBudgetPlanUseCase.name)

  constructor(
    private readonly budgetPlans: IBudgetPlanRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: ReviseBudgetPlanInput): Promise<BudgetPlanRecord> {
    const { sourceId, revised } = await this.budgetPlans.withTransaction(
      async (tx) => {
        const initial = await this.budgetPlans.findById(input.id, tx)
        if (!initial) {
          throw new NotFoundException('Budget plan not found')
        }

        await this.budgetPlans.acquireAcademicYearLock(
          initial.academicYearId,
          tx,
        )

        const source = await this.budgetPlans.findById(input.id, tx)
        if (!source) {
          throw new NotFoundException('Budget plan not found')
        }
        assertRevisableBudgetPlan(source)

        const maxVersion = await this.budgetPlans.findMaxVersionByAcademicYear(
          source.academicYearId,
          tx,
        )

        const created = await this.budgetPlans.createDraft(
          {
            id: randomUUID(),
            academicYearId: source.academicYearId,
            name: source.name,
            startDate: source.startDate,
            endDate: source.endDate,
            version: maxVersion + 1,
            createdBy: input.actorId,
            lines: source.lines.map((line) => ({
              id: randomUUID(),
              fundId: line.fundId,
              categoryId: line.categoryId,
              plannedAmountCents: line.plannedAmountCents,
              note: line.note,
            })),
          },
          tx,
        )

        return { sourceId: source.id, revised: created }
      },
    )

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-budgets.manage',
      resource: 'finance-budgets',
      resourceId: revised.id,
      metadata: {
        sourcePlanId: sourceId,
        academicYearId: revised.academicYearId,
        version: revised.version,
        name: revised.name,
        startDate: formatWibDate(revised.startDate),
        endDate: formatWibDate(revised.endDate),
      },
    })

    return revised
  }
}
