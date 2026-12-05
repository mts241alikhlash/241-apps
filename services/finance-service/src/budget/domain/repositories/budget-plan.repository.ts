import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { BudgetPlanStatus } from '../../../shared/domain/enums.js'
import type {
  BudgetPlanRecord,
  CashRealizationAggregateRow,
} from '../entities/budget.entity.js'

export interface ListBudgetPlansFilter {
  academicYearId?: string
  status?: BudgetPlanStatus
}

export interface BudgetLineRepoInput {
  id: string
  fundId: string
  categoryId: string
  plannedAmountCents: bigint
  note: string | null
}

export interface CreateBudgetPlanRepoInput {
  id: string
  academicYearId: string
  name: string
  startDate: Date
  endDate: Date
  version: number
  createdBy: string | null
  lines: readonly BudgetLineRepoInput[]
}

export interface UpdateBudgetPlanRepoInput {
  name?: string
  startDate?: Date
  endDate?: Date
  lines?: readonly BudgetLineRepoInput[]
}

export abstract class IBudgetPlanRepository {
  abstract withTransaction<T>(fn: (tx: LedgerTx) => Promise<T>): Promise<T>
  abstract acquireAcademicYearLock(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<void>
  abstract findAll(filter?: ListBudgetPlansFilter): Promise<BudgetPlanRecord[]>
  abstract findById(id: string, tx?: LedgerTx): Promise<BudgetPlanRecord | null>
  abstract findMaxVersionByAcademicYear(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<number>
  abstract createDraft(
    input: CreateBudgetPlanRepoInput,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord>
  abstract updateDraft(
    id: string,
    input: UpdateBudgetPlanRepoInput,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord>
  abstract supersedeApprovedForYear(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<void>
  abstract markApproved(
    id: string,
    approvedBy: string,
    approvedAt: Date,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord>
  abstract readCashRealization(
    startDate: Date,
    endDate: Date,
    tx?: LedgerTx,
  ): Promise<CashRealizationAggregateRow[]>
}
