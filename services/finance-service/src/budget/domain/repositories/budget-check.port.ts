import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'

export interface CheckOutflowBudgetInput {
  transactionDate: Date
  fundId: string
  categoryId: string
  amountCents: bigint
  tx?: LedgerTx
}

export interface BudgetCheckResult {
  hasActiveBudget: boolean
  budgetPlanId: string | null
  budgetLineId: string | null
  plannedAmountCents: bigint | null
  realizedBeforeCents: bigint
  projectedAmountCents: bigint
  overageCents: bigint
  exceeded: boolean
}

export abstract class IBudgetCheckPort {
  abstract checkOutflow(
    input: CheckOutflowBudgetInput,
  ): Promise<BudgetCheckResult>
}
