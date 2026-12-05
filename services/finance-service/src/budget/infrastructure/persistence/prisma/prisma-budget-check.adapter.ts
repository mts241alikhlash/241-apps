import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import {
  type BudgetCheckResult,
  type CheckOutflowBudgetInput,
  IBudgetCheckPort,
} from '../../../domain/repositories/budget-check.port.js'
import { readCategoryOutflowRealizedFromPrisma } from './prisma-budget-realization.reader.js'

@Injectable()
export class PrismaBudgetCheckAdapter extends IBudgetCheckPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async checkOutflow(
    input: CheckOutflowBudgetInput,
  ): Promise<BudgetCheckResult> {
    const client =
      (input.tx as unknown as Prisma.TransactionClient | undefined) ??
      this.prisma

    const plan = await client.budgetPlan.findFirst({
      where: {
        status: 'APPROVED',
        startDate: { lte: input.transactionDate },
        endDate: { gte: input.transactionDate },
      },
      orderBy: [
        { startDate: 'desc' },
        { approvedAt: 'desc' },
        { version: 'desc' },
        { id: 'asc' },
      ],
      select: {
        id: true,
        startDate: true,
        endDate: true,
        lines: {
          where: {
            fundId: input.fundId,
            categoryId: input.categoryId,
          },
          select: {
            id: true,
            plannedAmount: true,
          },
        },
      },
    })

    const line = plan?.lines[0]
    if (!plan || !line) {
      return {
        hasActiveBudget: Boolean(plan),
        budgetPlanId: plan?.id ?? null,
        budgetLineId: null,
        plannedAmountCents: null,
        realizedBeforeCents: 0n,
        projectedAmountCents: input.amountCents,
        overageCents: 0n,
        exceeded: false,
      }
    }

    if (input.tx) {
      const lockKey = `budget_check:${plan.id}:${input.fundId}:${input.categoryId}`
      await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`
    }

    const realizedBeforeCents = await readCategoryOutflowRealizedFromPrisma(
      client,
      {
        startDate: plan.startDate,
        endDate: plan.endDate,
        fundId: input.fundId,
        categoryId: input.categoryId,
      },
    )
    const plannedAmountCents = parseRupiahToCents(line.plannedAmount.toString())
    const projectedAmountCents = realizedBeforeCents + input.amountCents
    const exceeded = projectedAmountCents > plannedAmountCents
    const overageCents = exceeded
      ? projectedAmountCents - plannedAmountCents
      : 0n

    return {
      hasActiveBudget: true,
      budgetPlanId: plan.id,
      budgetLineId: line.id,
      plannedAmountCents,
      realizedBeforeCents,
      projectedAmountCents,
      overageCents,
      exceeded,
    }
  }
}
