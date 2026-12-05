import type { PostedJournal } from '../../../ledger/domain/ledger.port.js'
import type {
  AdmissionPaymentBankAccountRef,
  AdmissionPaymentStatusFilter,
} from '../../../platform/admission-payments/admission-payments.port.js'
import type {
  PayrollRunKindFilter,
  PayrollRunStatusFilter,
  PayrollRunTotalsRef,
} from '../../../platform/payroll-runs/payroll-runs.port.js'

export interface PostedIntegrationJournalRef {
  id: string
  entryNumber: string
  sourceId: string | null
  sourceRef: string
  cashNetOutflowCents: bigint
}

export interface AdmissionPaymentQueueItem {
  paymentId: string
  applicationId: string
  registrationNumber: string
  applicantName: string
  waveName: string
  amount: number
  status: AdmissionPaymentStatusFilter
  transferDate: string | null
  verifiedAt: string | null
  bankAccount: AdmissionPaymentBankAccountRef | null
  importedJournalId: string | null
  importedEntryNumber: string | null
  statusMismatch: boolean
}

export interface PostAdmissionPaymentsResult {
  importedCount: number
  totalAmountCents: bigint
  entries: PostedJournal[]
}

export interface PayrollRunQueueItem {
  id: string
  year: number
  month: number
  kind: PayrollRunKindFilter
  sequence: number
  status: PayrollRunStatusFilter
  note: string | null
  approvedAt: string | null
  createdAt: string
  totals: PayrollRunTotalsRef
  postedNetCents: bigint
  deltaNetCents: bigint
  superseded: boolean
  importedJournalId: string | null
  importedEntryNumber: string | null
}

export interface PostPayrollRunResult {
  payrollRunId: string
  year: number
  month: number
  kind: PayrollRunKindFilter
  sequence: number
  postedNetBeforeCents: bigint
  deltaNetCents: bigint
  postedNetAfterCents: bigint
  journal: PostedJournal
}
