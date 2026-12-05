import type { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { ListBudgetPlansFilter } from '../../../domain/repositories/budget-plan.repository.js'
import {
  BUDGET_PLAN_INCLUDE,
  toBudgetPlanRecord,
} from './prisma-budget-plan.includes.js'

type BudgetDbClient = PrismaService | Prisma.TransactionClient

export async function findAllBudgetPlans(
  client: BudgetDbClient,
  filter?: ListBudgetPlansFilter,
): Promise<BudgetPlanRecord[]> {
  const rows = await client.budgetPlan.findMany({
    where: {
      ...(filter?.academicYearId !== undefined && {
        academicYearId: filter.academicYearId,
      }),
      ...(filter?.status !== undefined && { status: filter.status }),
    },
    include: BUDGET_PLAN_INCLUDE,
    orderBy: [{ startDate: 'desc' }, { version: 'desc' }, { id: 'asc' }],
  })
  return rows.map(toBudgetPlanRecord)
}

export async function findBudgetPlanById(
  client: BudgetDbClient,
  id: string,
): Promise<BudgetPlanRecord | null> {
  const row = await client.budgetPlan.findUnique({
    where: { id },
    include: BUDGET_PLAN_INCLUDE,
  })
  return row ? toBudgetPlanRecord(row) : null
}

export async function findMaxVersionForAcademicYear(
  client: BudgetDbClient,
  academicYearId: string,
): Promise<number> {
  const aggregate = await client.budgetPlan.aggregate({
    where: { academicYearId },
    _max: { version: true },
  })
  return aggregate._max.version ?? 0
}

export async function findActiveApprovedBudgetPlan(
  client: BudgetDbClient,
  asOfDate: Date,
): Promise<BudgetPlanRecord | null> {
  const row = await client.budgetPlan.findFirst({
    where: {
      status: 'APPROVED',
      startDate: { lte: asOfDate },
      endDate: { gte: asOfDate },
    },
    include: BUDGET_PLAN_INCLUDE,
    orderBy: [
      { startDate: 'desc' },
      { approvedAt: 'desc' },
      { version: 'desc' },
      { id: 'asc' },
    ],
  })
  return row ? toBudgetPlanRecord(row) : null
}
