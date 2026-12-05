import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import {
  assertBudgetDraftStatus,
  assertBudgetLineInputs,
  assertValidDateRange,
  type BudgetLineDraftInput,
  normalizePlanName,
} from '../../../domain/policies/budget.policy.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { BudgetLineValidatorService } from '../../services/budget-line-validator.service.js'

export interface UpdateBudgetPlanInput {
  name?: string
  startDate?: Date
  endDate?: Date
  lines?: readonly BudgetLineDraftInput[]
  actorId: string
}

@Injectable()
export class UpdateBudgetPlanUseCase {
  private readonly logger = new Logger(UpdateBudgetPlanUseCase.name)

  constructor(
    private readonly budgetPlans: IBudgetPlanRepository,
    private readonly lineValidator: BudgetLineValidatorService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    id: string,
    input: UpdateBudgetPlanInput,
  ): Promise<BudgetPlanRecord> {
    const normalizedName =
      input.name !== undefined ? normalizePlanName(input.name) : undefined
    if (input.lines !== undefined) {
      assertBudgetLineInputs(input.lines)
    }

    const updated = await this.budgetPlans.withTransaction(async (tx) => {
      const initial = await this.budgetPlans.findById(id, tx)
      if (!initial) {
        throw new NotFoundException('Budget plan not found')
      }

      await this.budgetPlans.acquireAcademicYearLock(initial.academicYearId, tx)

      const existing = await this.budgetPlans.findById(id, tx)
      if (!existing) {
        throw new NotFoundException('Budget plan not found')
      }
      assertBudgetDraftStatus(existing.status)

      const nextStartDate = input.startDate ?? existing.startDate
      const nextEndDate = input.endDate ?? existing.endDate
      assertValidDateRange(nextStartDate, nextEndDate)

      const normalizedLines =
        input.lines !== undefined
          ? await this.lineValidator.validateAndNormalize(input.lines, tx)
          : undefined

      return this.budgetPlans.updateDraft(
        id,
        {
          ...(normalizedName !== undefined && { name: normalizedName }),
          ...(input.startDate !== undefined && { startDate: input.startDate }),
          ...(input.endDate !== undefined && { endDate: input.endDate }),
          ...(normalizedLines !== undefined && {
            lines: normalizedLines.map((line) => ({
              id: randomUUID(),
              fundId: line.fundId,
              categoryId: line.categoryId,
              plannedAmountCents: line.plannedAmountCents,
              note: line.note,
            })),
          }),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-budgets.manage',
      resource: 'finance-budgets',
      resourceId: updated.id,
      metadata: {
        academicYearId: updated.academicYearId,
        version: updated.version,
        name: updated.name,
        startDate: formatWibDate(updated.startDate),
        endDate: formatWibDate(updated.endDate),
        lineCount: updated.lines.length,
      },
    })

    return updated
  }
}
