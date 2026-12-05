import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import {
  assertBudgetLineInputs,
  assertValidDateRange,
  type BudgetLineDraftInput,
  normalizePlanName,
} from '../../../domain/policies/budget.policy.js'
import { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { BudgetLineValidatorService } from '../../services/budget-line-validator.service.js'

export interface CreateBudgetPlanInput {
  academicYearId: string
  name: string
  startDate: Date
  endDate: Date
  lines: readonly BudgetLineDraftInput[]
  actorId: string
}

@Injectable()
export class CreateBudgetPlanUseCase {
  private readonly logger = new Logger(CreateBudgetPlanUseCase.name)

  constructor(
    private readonly budgetPlans: IBudgetPlanRepository,
    private readonly academicLookup: IAcademicLookupPort,
    private readonly lineValidator: BudgetLineValidatorService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: CreateBudgetPlanInput): Promise<BudgetPlanRecord> {
    const name = normalizePlanName(input.name)
    assertValidDateRange(input.startDate, input.endDate)
    assertBudgetLineInputs(input.lines)

    const academicYears = await this.academicLookup.listAcademicYears()
    if (!academicYears.some((year) => year.id === input.academicYearId)) {
      throw new NotFoundException('Academic year not found')
    }

    const created = await this.budgetPlans.withTransaction(async (tx) => {
      await this.budgetPlans.acquireAcademicYearLock(input.academicYearId, tx)
      const normalizedLines = await this.lineValidator.validateAndNormalize(
        input.lines,
        tx,
      )
      const maxVersion = await this.budgetPlans.findMaxVersionByAcademicYear(
        input.academicYearId,
        tx,
      )

      return this.budgetPlans.createDraft(
        {
          id: randomUUID(),
          academicYearId: input.academicYearId,
          name,
          startDate: input.startDate,
          endDate: input.endDate,
          version: maxVersion + 1,
          createdBy: input.actorId,
          lines: normalizedLines.map((line) => ({
            id: randomUUID(),
            fundId: line.fundId,
            categoryId: line.categoryId,
            plannedAmountCents: line.plannedAmountCents,
            note: line.note,
          })),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-budgets.manage',
      resource: 'finance-budgets',
      resourceId: created.id,
      metadata: {
        academicYearId: created.academicYearId,
        version: created.version,
        name: created.name,
        startDate: formatWibDate(created.startDate),
        endDate: formatWibDate(created.endDate),
        lineCount: created.lines.length,
      },
    })

    return created
  }
}
