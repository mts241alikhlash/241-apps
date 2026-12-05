import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  BillAdjustmentKind,
  BillStatus,
  PayerKind,
} from '../../../shared/domain/enums.js'
import type { StudentBillRecord } from '../entities/bill.entity.js'

export const BILL_SORT_KEYS = [
  'issueDate',
  'dueDate',
  'billNumber',
  'totalAmount',
  'createdAt',
] as const
export type BillSortKey = (typeof BILL_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface ListBillsRepoFilter {
  page: number
  limit: number
  sortBy: BillSortKey
  sortOrder: SortOrder
  payerUserId?: string
  payerKind?: PayerKind
  fundId?: string
  academicYearId?: string
  semesterId?: string
  status?: BillStatus
  overdueOnly?: boolean
  todayWib?: Date
  isOpeningBalance?: boolean
  periodYear?: number
  periodMonth?: number
  search?: string
}

export interface CreateBillItemRepoInput {
  id: string
  payerUserId: string
  feeTypeId: string
  fundId: string
  categoryId: string
  receivableCoaId: string
  revenueCoaId: string
  description: string
  periodYear: number | null
  periodMonth: number | null
  amountCents: bigint
  waivedAmountCents: bigint
}

export interface CreateBillInitialAdjustmentRepoInput {
  id: string
  billItemId: string
  kind: 'WAIVER'
  amountCents: bigint
  reason: string
  approvedBy: string
  journalEntryId: string
}

export interface CreateBillRepoInput {
  id: string
  billNumber: string
  payerUserId: string
  payerKind: PayerKind
  payerNameSnapshot: string
  payerCodeSnapshot: string
  admissionApplicationId: string | null
  studentId: string | null
  academicYearId: string
  semesterId: string | null
  periodYear: number | null
  periodMonth: number | null
  issueDate: Date
  dueDate: Date | null
  isOpeningBalance: boolean
  feePackageId: string | null
  totalAmountCents: bigint
  waivedAmountCents: bigint
  status: BillStatus
  maxInstallmentSemesters: number | null
  note: string | null
  issueJournalEntryId: string
  createdBy: string
  items: readonly CreateBillItemRepoInput[]
  adjustments: readonly CreateBillInitialAdjustmentRepoInput[]
}

export interface CreateBillAdjustmentRepoInput {
  id: string
  billId: string
  billItemId: string
  kind: BillAdjustmentKind
  amountCents: bigint
  reason: string
  approvedBy: string
  journalEntryId: string
  newBillWaivedAmountCents: bigint
  newBillWrittenOffAmountCents: bigint
  newBillStatus: BillStatus
  newItemWaivedAmountCents: bigint
  newItemWrittenOffAmountCents: bigint
}

export interface VoidBillRepoInput {
  id: string
  voidReason: string
}

export interface BillItemPaidAmountUpdateInput {
  billItemId: string
  newPaidAmountCents: bigint
}

export interface BillPaidAmountUpdateInput {
  billId: string
  newPaidAmountCents: bigint
  newStatus: BillStatus
  items: readonly BillItemPaidAmountUpdateInput[]
}

export abstract class IBillRepository {
  abstract findPaginated(
    filter: ListBillsRepoFilter,
  ): Promise<PaginatedResponse<StudentBillRecord>>
  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<StudentBillRecord | null>
  abstract findByIds(
    ids: readonly string[],
    tx?: LedgerTx,
  ): Promise<StudentBillRecord[]>
  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<StudentBillRecord | null>
  abstract findByIdsForUpdate(
    ids: readonly string[],
    tx: LedgerTx,
  ): Promise<StudentBillRecord[]>
  abstract acquireMonthlyLock(
    input: {
      payerUserId: string
      feeTypeId: string
      periodYear: number
      periodMonth: number
    },
    tx: LedgerTx,
  ): Promise<void>
  abstract findMonthlyBilledPayerUserIds(
    input: {
      feeTypeId: string
      periodYear: number
      periodMonth: number
      payerUserIds?: readonly string[]
    },
    tx?: LedgerTx,
  ): Promise<Set<string>>
  abstract createBill(
    input: CreateBillRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord>
  abstract applyAdjustment(
    input: CreateBillAdjustmentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord>
  abstract applyPaidAmounts(
    updates: readonly BillPaidAmountUpdateInput[],
    tx: LedgerTx,
  ): Promise<StudentBillRecord[]>
  abstract markVoided(
    input: VoidBillRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord>
}
