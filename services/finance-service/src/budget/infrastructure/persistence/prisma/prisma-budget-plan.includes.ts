import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  BudgetLineRecord,
  BudgetPlanRecord,
} from '../../../domain/entities/budget.entity.js'

export const BUDGET_PLAN_INCLUDE = {
  lines: {
    include: {
      fund: {
        select: {
          code: true,
          name: true,
          kind: true,
          restriction: true,
          sortOrder: true,
        },
      },
      category: {
        select: {
          code: true,
          name: true,
          direction: true,
        },
      },
    },
    orderBy: [
      { fund: { sortOrder: 'asc' } },
      { category: { direction: 'asc' } },
      { category: { code: 'asc' } },
      { id: 'asc' },
    ],
  },
} satisfies Prisma.BudgetPlanInclude

export type BudgetPlanWithLines = Prisma.BudgetPlanGetPayload<{
  include: typeof BUDGET_PLAN_INCLUDE
}>

export function toBudgetLineRecord(
  line: BudgetPlanWithLines['lines'][number],
): BudgetLineRecord {
  return {
    id: line.id,
    budgetPlanId: line.budgetPlanId,
    fundId: line.fundId,
    categoryId: line.categoryId,
    plannedAmountCents: parseRupiahToCents(line.plannedAmount.toString()),
    note: line.note,
    createdAt: line.createdAt,
    updatedAt: line.updatedAt,
    fundCode: line.fund.code,
    fundName: line.fund.name,
    fundKind: line.fund.kind,
    fundRestriction: line.fund.restriction,
    categoryCode: line.category.code,
    categoryName: line.category.name,
    categoryDirection: line.category.direction,
  }
}

export function toBudgetPlanRecord(
  plan: BudgetPlanWithLines,
): BudgetPlanRecord {
  return {
    id: plan.id,
    academicYearId: plan.academicYearId,
    name: plan.name,
    startDate: plan.startDate,
    endDate: plan.endDate,
    version: plan.version,
    status: plan.status,
    approvedBy: plan.approvedBy,
    approvedAt: plan.approvedAt,
    createdBy: plan.createdBy,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
    lines: plan.lines.map(toBudgetLineRecord),
  }
}
