import type { Prisma } from '../../../../generated/prisma/client.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type {
  CreateBudgetPlanRepoInput,
  UpdateBudgetPlanRepoInput,
} from '../../../domain/repositories/budget-plan.repository.js'
import {
  BUDGET_PLAN_INCLUDE,
  toBudgetPlanRecord,
} from './prisma-budget-plan.includes.js'

export async function lockBudgetAcademicYear(
  client: Prisma.TransactionClient,
  academicYearId: string,
): Promise<void> {
  const lockKey = `budget_year:${academicYearId}`
  await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`
}

export async function insertBudgetPlanDraft(
  client: Prisma.TransactionClient,
  input: CreateBudgetPlanRepoInput,
): Promise<BudgetPlanRecord> {
  const created = await client.budgetPlan.create({
    data: {
      id: input.id,
      academicYearId: input.academicYearId,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      version: input.version,
      status: 'DRAFT',
      createdBy: input.createdBy,
      lines: {
        create: input.lines.map((line) => ({
          id: line.id,
          fundId: line.fundId,
          categoryId: line.categoryId,
          plannedAmount: centsToDecimalString(line.plannedAmountCents),
          note: line.note,
        })),
      },
    },
    include: BUDGET_PLAN_INCLUDE,
  })
  return toBudgetPlanRecord(created)
}

export async function updateBudgetPlanDraft(
  client: Prisma.TransactionClient,
  id: string,
  input: UpdateBudgetPlanRepoInput,
): Promise<BudgetPlanRecord> {
  const updated = await client.budgetPlan.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.startDate !== undefined && { startDate: input.startDate }),
      ...(input.endDate !== undefined && { endDate: input.endDate }),
      ...(input.lines !== undefined && {
        lines: {
          deleteMany: {},
          create: input.lines.map((line) => ({
            id: line.id,
            fundId: line.fundId,
            categoryId: line.categoryId,
            plannedAmount: centsToDecimalString(line.plannedAmountCents),
            note: line.note,
          })),
        },
      }),
    },
    include: BUDGET_PLAN_INCLUDE,
  })
  return toBudgetPlanRecord(updated)
}

export async function supersedeApprovedBudgetPlans(
  client: Prisma.TransactionClient,
  academicYearId: string,
): Promise<void> {
  await client.budgetPlan.updateMany({
    where: { academicYearId, status: 'APPROVED' },
    data: { status: 'SUPERSEDED' },
  })
}

export async function approveBudgetPlanRecord(
  client: Prisma.TransactionClient,
  id: string,
  approvedBy: string,
  approvedAt: Date,
): Promise<BudgetPlanRecord> {
  const updated = await client.budgetPlan.update({
    where: { id },
    data: {
      status: 'APPROVED',
      approvedBy,
      approvedAt,
    },
    include: BUDGET_PLAN_INCLUDE,
  })
  return toBudgetPlanRecord(updated)
}
