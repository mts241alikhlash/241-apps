import type {
  AccountItem,
  CashAccountItem,
  CashTransactionItem,
  CashTransferItem,
  FundItem,
  JournalEntryItem,
  TransactionCategoryItem,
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
}
