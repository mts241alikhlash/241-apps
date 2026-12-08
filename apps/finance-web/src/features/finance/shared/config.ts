import type {
  AccountItem,
  AdmissionPaymentStatus,
  ArrearsStudentStatus,
  BillAdjustmentItem,
  BudgetPlanStatus,
  CashAccountItem,
  CashierDepositSourceType,
  CashierDepositStatus,
  CashTransactionItem,
  CashTransferItem,
  FeeTypeItem,
  FundItem,
  JournalEntryItem,
  PayrollRunKind,
  StudentBillItem,
  StudentFeeConcessionItem,
  StudentPaymentItem,
  StudentSavingsTransactionItem,
  TransactionCategoryItem,
  TransferConfirmationStatus,
} from './types'

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

export const ACCOUNT_TYPE_LABELS: Record<AccountItem['type'], string> = {
  ASSET: 'Aset',
  LIABILITY: 'Kewajiban',
  NET_ASSET: 'Aset Neto',
  REVENUE: 'Pendapatan',
  EXPENSE: 'Beban',
}

export const NORMAL_BALANCE_LABELS: Record<
  AccountItem['normalBalance'],
  string
> = {
  DEBIT: 'Debit',
  CREDIT: 'Kredit',
}

export const RESTRICTION_LABELS: Record<FundItem['restriction'], string> = {
  UNRESTRICTED: 'Tidak Terikat',
  RESTRICTED: 'Terikat',
}

export const FUND_KIND_LABELS: Record<FundItem['kind'], string> = {
  OPERATIONAL: 'Operasional',
  SAVINGS: 'Tabungan',
}

export const CASH_ACCOUNT_TYPE_LABELS: Record<CashAccountItem['type'], string> =
  {
    CASH: 'Kas Tunai',
    BANK: 'Bank',
  }

export const CATEGORY_DIRECTION_LABELS: Record<
  TransactionCategoryItem['direction'],
  string
> = {
  INFLOW: 'Pemasukan',
  OUTFLOW: 'Pengeluaran',
}

export const CATEGORY_SCOPE_LABELS: Record<
  TransactionCategoryItem['scope'],
  string
> = {
  GENERAL: 'Umum',
  INTERNAL: 'Internal',
  EXTERNAL: 'Eksternal',
}

export const CASH_TRANSACTION_STATUS_LABELS: Record<
  CashTransactionItem['status'],
  string
> = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'Menunggu Persetujuan',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
  VOIDED: 'Dibatalkan',
}

export const CASH_TRANSACTION_STATUS_VARIANTS: Record<
  CashTransactionItem['status'],
  'secondary' | 'warning' | 'success' | 'destructive' | 'outline'
> = {
  DRAFT: 'secondary',
  PENDING_APPROVAL: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  VOIDED: 'outline',
}

export const TRANSFER_STATUS_LABELS: Record<
  CashTransferItem['status'],
  string
> = {
  POSTED: 'Diposting',
  VOIDED: 'Dibatalkan',
}

export const JOURNAL_STATUS_LABELS: Record<JournalEntryItem['status'], string> =
  {
    POSTED: 'Diposting',
    REVERSED: 'Dibalik',
  }

export const JOURNAL_SOURCE_TYPE_LABELS: Record<
  JournalEntryItem['sourceType'],
  string
> = {
  OPENING_BALANCE: 'Saldo Awal',
  CASH_INFLOW: 'Kas Masuk',
  CASH_OUTFLOW: 'Kas Keluar',
  CASH_TRANSFER: 'Pindah Kas',
  FUND_TRANSFER: 'Pindah Pos',
  BILL_ISSUE: 'Tagihan Santri',
  BILL_PAYMENT: 'Pembayaran Tagihan',
  BILL_WAIVER: 'Keringanan Tagihan',
  BILL_WRITEOFF: 'Penghapusan Tagihan',
  SAVINGS_DEPOSIT: 'Setoran Tabungan',
  SAVINGS_WITHDRAWAL: 'Penarikan Tabungan',
  ADMISSION_IMPORT: 'Impor PSB',
  PAYROLL_IMPORT: 'Impor Gaji',
  MANUAL_ADJUSTMENT: 'Penyesuaian Manual',
  REVERSAL: 'Jurnal Pembalik',
}

export const BILLING_CYCLE_LABELS: Record<FeeTypeItem['billingCycle'], string> =
  {
    MONTHLY: 'Bulanan',
    SEMESTER: 'Semester',
    ONE_TIME: 'Sekali Bayar',
  }

export const DISCOUNT_TYPE_LABELS: Record<
  StudentFeeConcessionItem['discountType'],
  string
> = {
  PERCENTAGE: 'Persentase (%)',
  FIXED_AMOUNT: 'Nominal Tetap (Rp)',
}

export const PAYER_KIND_LABELS: Record<StudentBillItem['payerKind'], string> = {
  STUDENT: 'Santri Aktif',
  APPLICANT: 'Pendaftar PSB',
}

const payerKindKeys = Object.keys(
  PAYER_KIND_LABELS,
) as StudentBillItem['payerKind'][]

export const PAYER_KIND_VALUES = payerKindKeys as [
  StudentBillItem['payerKind'],
  ...StudentBillItem['payerKind'][],
]

export const PAYER_KINDS = Object.fromEntries(
  payerKindKeys.map((key) => [key, key]),
) as Record<StudentBillItem['payerKind'], StudentBillItem['payerKind']>

export const BILL_STATUS_LABELS: Record<StudentBillItem['status'], string> = {
  OPEN: 'Belum Lunas',
  PARTIAL: 'Dicicil',
  PAID: 'Lunas',
  WAIVED: 'Dibebaskan',
  WRITTEN_OFF: 'Dihapusbukukan',
  VOIDED: 'Dibatalkan',
}

export const BILL_STATUS_VARIANTS: Record<
  StudentBillItem['status'],
  'info' | 'warning' | 'success' | 'secondary' | 'destructive' | 'outline'
> = {
  OPEN: 'info',
  PARTIAL: 'warning',
  PAID: 'success',
  WAIVED: 'secondary',
  WRITTEN_OFF: 'destructive',
  VOIDED: 'outline',
}

export const BILL_ADJUSTMENT_KIND_LABELS: Record<
  BillAdjustmentItem['kind'],
  string
> = {
  WAIVER: 'Potongan / Keringanan',
  WRITEOFF: 'Hapus Buku Piutang',
}

export const PAYMENT_METHOD_LABELS: Record<
  StudentPaymentItem['paymentMethod'],
  string
> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer Bank',
}

const paymentMethodKeys = Object.keys(
  PAYMENT_METHOD_LABELS,
) as StudentPaymentItem['paymentMethod'][]

export const PAYMENT_METHOD_VALUES = paymentMethodKeys as [
  StudentPaymentItem['paymentMethod'],
  ...StudentPaymentItem['paymentMethod'][],
]

export const PAYMENT_STATUS_LABELS: Record<
  StudentPaymentItem['status'],
  string
> = {
  POSTED: 'Diposting',
  VOIDED: 'Dibatalkan',
}

export const PAYMENT_STATUS_VARIANTS: Record<
  StudentPaymentItem['status'],
  'success' | 'outline'
> = {
  POSTED: 'success',
  VOIDED: 'outline',
}

export const TRANSFER_CONFIRMATION_STATUS_LABELS: Record<
  TransferConfirmationStatus,
  string
> = {
  PENDING: 'Menunggu',
  APPROVED: 'Diterima',
  REJECTED: 'Ditolak',
}

export const TRANSFER_CONFIRMATION_STATUS_VARIANTS: Record<
  TransferConfirmationStatus,
  'warning' | 'success' | 'destructive'
> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
}

export const CASHIER_DEPOSIT_STATUS_LABELS: Record<
  CashierDepositStatus,
  string
> = {
  DRAFT: 'Draf',
  SUBMITTED: 'Diajukan',
  RECEIVED: 'Diterima',
  REJECTED: 'Ditolak',
}

export const CASHIER_DEPOSIT_STATUS_VARIANTS: Record<
  CashierDepositStatus,
  'secondary' | 'warning' | 'success' | 'destructive'
> = {
  DRAFT: 'secondary',
  SUBMITTED: 'warning',
  RECEIVED: 'success',
  REJECTED: 'destructive',
}

export const CASHIER_DEPOSIT_SOURCE_LABELS: Record<
  CashierDepositSourceType,
  string
> = {
  BILL_PAYMENT: 'Pembayaran Tagihan',
  SAVINGS_DEPOSIT: 'Tabungan Tunai',
  CASH_INFLOW: 'Kas Masuk Lain',
}

export const CASHIER_DEPOSIT_SOURCE_SHORT_LABELS: Record<
  CashierDepositSourceType,
  string
> = {
  BILL_PAYMENT: 'Tagihan',
  SAVINGS_DEPOSIT: 'Tabungan',
  CASH_INFLOW: 'Kas Masuk',
}

export const CASHIER_DEPOSIT_SOURCE_VARIANTS: Record<
  CashierDepositSourceType,
  'info' | 'success' | 'secondary'
> = {
  BILL_PAYMENT: 'info',
  SAVINGS_DEPOSIT: 'success',
  CASH_INFLOW: 'secondary',
}

export const ARREARS_STUDENT_STATUS_LABELS: Record<
  ArrearsStudentStatus,
  string
> = {
  ACTIVE: 'Santri Aktif',
  GRADUATED: 'Alumni',
  TRANSFERRED: 'Pindah',
  DROPPED: 'Keluar',
}

export const SAVINGS_TX_TYPE_LABELS: Record<
  StudentSavingsTransactionItem['type'],
  string
> = {
  DEPOSIT: 'Setoran',
  WITHDRAWAL: 'Penarikan',
  OPENING_BALANCE: 'Saldo Awal',
}

export const SAVINGS_TX_TYPE_VARIANTS: Record<
  StudentSavingsTransactionItem['type'],
  'success' | 'destructive' | 'info'
> = {
  DEPOSIT: 'success',
  WITHDRAWAL: 'destructive',
  OPENING_BALANCE: 'info',
}

export const SAVINGS_TX_STATUS_LABELS: Record<
  StudentSavingsTransactionItem['status'],
  string
> = {
  POSTED: 'Diposting',
  VOIDED: 'Dibatalkan',
}

export const SAVINGS_TX_STATUS_VARIANTS: Record<
  StudentSavingsTransactionItem['status'],
  'success' | 'outline'
> = {
  POSTED: 'success',
  VOIDED: 'outline',
}

export const BUDGET_PLAN_STATUS_LABELS: Record<BudgetPlanStatus, string> = {
  DRAFT: 'Draf',
  APPROVED: 'Disetujui',
  SUPERSEDED: 'Digantikan',
}

export const BUDGET_PLAN_STATUS_VARIANTS: Record<
  BudgetPlanStatus,
  'secondary' | 'success' | 'outline'
> = {
  DRAFT: 'secondary',
  APPROVED: 'success',
  SUPERSEDED: 'outline',
}

export const ADMISSION_PAYMENT_STATUS_LABELS: Record<
  AdmissionPaymentStatus,
  string
> = {
  UNPAID: 'Belum Dibayar',
  PENDING: 'Menunggu Verifikasi',
  VERIFIED: 'Terverifikasi',
  REJECTED: 'Ditolak',
}

export const ADMISSION_PAYMENT_STATUS_VARIANTS: Record<
  AdmissionPaymentStatus,
  'outline' | 'secondary' | 'success' | 'destructive'
> = {
  UNPAID: 'outline',
  PENDING: 'secondary',
  VERIFIED: 'success',
  REJECTED: 'destructive',
}

export const PAYROLL_RUN_KIND_LABELS: Record<PayrollRunKind, string> = {
  ORIGINAL: 'Gaji Utama',
  ADJUSTMENT: 'Penyesuaian',
}

export const SUBLEDGER_REVERSAL_BLOCKED_SOURCES = new Set<
  JournalEntryItem['sourceType']
>(['CASH_INFLOW', 'CASH_OUTFLOW', 'CASH_TRANSFER', 'FUND_TRANSFER'])

export const FINANCE_ERROR_MESSAGES: Record<string, string> = {
  SYSTEM_ACCOUNT_IMMUTABLE:
    'Akun sistem tidak dapat diubah struktur atau status aktifnya.',
  SYSTEM_FUND_IMMUTABLE:
    'Pos sistem tidak dapat dihapus atau diubah struktur utamanya.',
  SAVINGS_OPENING_USE_SUBLEDGER:
    'Saldo awal pos tabungan harus dimasukkan melalui subledger tabungan santri.',
  SAVINGS_TRANSFER_FORBIDDEN:
    'Pos Tabungan tidak dapat digunakan pada transaksi kas harian atau pindah pos.',
  PERIOD_CLOSED: 'Periode fiskal tersebut sudah ditutup.',
  INSUFFICIENT_BALANCE:
    'Saldo akun kas atau saldo pos tidak mencukupi untuk transaksi ini.',
  PENDING_APPROVAL_EXISTS:
    'Periode belum dapat ditutup karena masih ada transaksi menunggu persetujuan.',
  CATEGORY_COA_MISMATCH:
    'Arah kategori harus sesuai dengan tipe akun COA (Pemasukan ke Pendapatan, Pengeluaran ke Beban).',
  UNBALANCED_JOURNAL: 'Total Debit harus sama dengan Total Kredit.',
  INVALID_PROOF_FILE:
    'Berkas bukti tidak valid. Gunakan file PDF, JPG, atau PNG maksimal 5 MB.',
  OVER_BUDGET_CONFIRMATION_REQUIRED:
    'Nominal transaksi melebihi anggaran yang ditetapkan. Konfirmasi diperlukan untuk melanjutkan.',
  DUPLICATE_SOURCE_REF:
    'Referensi sumber jurnal tersebut sudah pernah dicatat.',
  INVALID_FEE_CONFIGURATION:
    'Konfigurasi tarif, akun COA, atau aturan keringanan tidak valid.',
  BILL_ALREADY_VOIDED: 'Tagihan sudah berstatus dibatalkan.',
  BILL_HAS_PAYMENTS:
    'Tagihan yang sudah memiliki pembayaran tidak dapat dibatalkan.',
  OVERPAYMENT_NOT_ALLOWED:
    'Nominal alokasi melebihi sisa tagihan yang tersedia.',
  PAYMENT_ALREADY_VOIDED: 'Pembayaran sudah berstatus dibatalkan.',
  INSUFFICIENT_SAVINGS_BALANCE: 'Saldo tabungan santri tidak mencukupi.',
  SAVINGS_TX_ALREADY_VOIDED: 'Transaksi tabungan sudah berstatus dibatalkan.',
  ALREADY_IMPORTED:
    'Item PPDB atau daftar gaji tersebut sudah pernah diposting ke jurnal.',
  SUPERSEDED_PAYROLL_RUN:
    'Daftar gaji tersebut sudah digantikan oleh daftar gaji penyesuaian berikutnya.',
  INVALID_PAYROLL_ALLOCATION:
    'Alokasi gaji per pos atau akun pemulihan tidak valid.',
  INVALID_ADMISSION_PAYMENT:
    'Data pembayaran PPDB tidak valid atau tidak dapat diposting.',
  BUDGET_PLAN_NOT_DRAFT:
    'Hanya rencana anggaran berstatus Draf yang dapat diubah.',
  BUDGET_PLAN_EMPTY:
    'Rencana anggaran harus memiliki minimal satu baris pos dan kategori.',
  INVALID_BUDGET_CONFIGURATION:
    'Konfigurasi tahun ajaran, tanggal, atau baris anggaran RAPBM tidak valid.',
}
