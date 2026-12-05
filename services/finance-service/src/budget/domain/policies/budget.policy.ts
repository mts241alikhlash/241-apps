import { ConflictException, NotFoundException } from '@nestjs/common'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { BudgetPlanStatus } from '../../../shared/domain/enums.js'
import type { BudgetPlanRecord } from '../entities/budget.entity.js'

export interface BudgetLineDraftInput {
  fundId: string
  categoryId: string
  plannedAmountCents: bigint
  note?: string | null
}

export interface NormalizedBudgetLineInput {
  fundId: string
  categoryId: string
  plannedAmountCents: bigint
  note: string | null
}

export function normalizePlanName(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length === 0) {
    throw new ApiBadRequestException(
      'INVALID_BUDGET_CONFIGURATION',
      'Budget plan name is required',
    )
  }
  return trimmed
}

export function normalizeBudgetNote(note?: string | null): string | null {
  const trimmed = note?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : null
}

export function assertValidDateRange(startDate: Date, endDate: Date): void {
  if (startDate.getTime() >= endDate.getTime()) {
    throw new ApiBadRequestException(
      'INVALID_BUDGET_CONFIGURATION',
      'startDate must be strictly before endDate',
    )
  }
}

export function assertBudgetLineInputs(
  lines: readonly BudgetLineDraftInput[],
): void {
  if (lines.length === 0) {
    throw new ApiBadRequestException(
      'INVALID_BUDGET_CONFIGURATION',
      'At least one budget line is required',
    )
  }

  const seenPairs = new Set<string>()
  for (const line of lines) {
    if (line.plannedAmountCents <= 0n) {
      throw new ApiBadRequestException(
        'INVALID_BUDGET_CONFIGURATION',
        'plannedAmount must be greater than zero',
      )
    }
    const key = `${line.fundId}:${line.categoryId}`
    if (seenPairs.has(key)) {
      throw new ApiBadRequestException(
        'INVALID_BUDGET_CONFIGURATION',
        'Duplicate (fundId, categoryId) budget line is not allowed',
      )
    }
    seenPairs.add(key)
  }
}

export function validateResolvedBudgetLines(
  lines: readonly BudgetLineDraftInput[],
  fundsById: ReadonlyMap<string, Fund>,
  categoriesById: ReadonlyMap<string, TransactionCategory>,
): NormalizedBudgetLineInput[] {
  assertBudgetLineInputs(lines)

  return lines.map((line) => {
    const fund = fundsById.get(line.fundId)
    if (!fund) {
      throw new NotFoundException(`Fund ${line.fundId} not found`)
    }
    if (fund.kind === 'SAVINGS') {
      throw new ApiConflictException(
        'SAVINGS_TRANSFER_FORBIDDEN',
        'Budget lines cannot target a SAVINGS fund',
      )
    }
    if (!fund.isActive) {
      throw new ApiBadRequestException(
        'INVALID_BUDGET_CONFIGURATION',
        `Fund ${fund.code} is inactive`,
      )
    }

    const category = categoriesById.get(line.categoryId)
    if (!category) {
      throw new NotFoundException(
        `Transaction category ${line.categoryId} not found`,
      )
    }
    if (category.fundId !== fund.id) {
      throw new ApiBadRequestException(
        'INVALID_BUDGET_CONFIGURATION',
        `Transaction category ${category.code} does not belong to fund ${fund.code}`,
      )
    }
    if (!category.isActive) {
      throw new ApiBadRequestException(
        'INVALID_BUDGET_CONFIGURATION',
        `Transaction category ${category.code} is inactive`,
      )
    }

    return {
      fundId: fund.id,
      categoryId: category.id,
      plannedAmountCents: line.plannedAmountCents,
      note: normalizeBudgetNote(line.note),
    }
  })
}

export function assertBudgetDraftStatus(status: BudgetPlanStatus): void {
  if (status !== 'DRAFT') {
    throw new ApiConflictException(
      'BUDGET_PLAN_NOT_DRAFT',
      'Only DRAFT budget plans can be modified or approved',
    )
  }
}

export function assertApprovableBudgetPlan(plan: BudgetPlanRecord): void {
  assertBudgetDraftStatus(plan.status)
  if (plan.lines.length === 0) {
    throw new ApiBadRequestException(
      'BUDGET_PLAN_EMPTY',
      'Cannot approve a budget plan with no lines',
    )
  }
  assertValidDateRange(plan.startDate, plan.endDate)
}

export function assertRevisableBudgetPlan(plan: BudgetPlanRecord): void {
  if (plan.status !== 'APPROVED') {
    throw new ConflictException('Only APPROVED budget plans can be revised')
  }
}
