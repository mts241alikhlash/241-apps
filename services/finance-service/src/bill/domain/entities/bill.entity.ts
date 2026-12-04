import type {
  BillAdjustmentKind,
  BillStatus,
  PayerKind,
} from '../../../shared/domain/enums.js'

export interface StudentBillItemRecord {
  id: string
  billId: string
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
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
  isVoided: boolean
  createdAt: Date
  updatedAt: Date
}

export interface StudentBillAdjustmentRecord {
  id: string
  billId: string
  billItemId: string
  kind: BillAdjustmentKind
  amountCents: bigint
  reason: string
  approvedBy: string
  journalEntryId: string
  createdAt: Date
}

export interface StudentBillRecord {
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
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
  status: BillStatus
  maxInstallmentSemesters: number | null
  note: string | null
  voidReason: string | null
  issueJournalEntryId: string | null
  createdBy: string
  createdAt: Date
  updatedAt: Date
  items: StudentBillItemRecord[]
  adjustments: StudentBillAdjustmentRecord[]
}
