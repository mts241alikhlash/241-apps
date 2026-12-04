import type {
  AccountItem,
  CashAccountItem,
  FundItem,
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

export const FINANCE_ERROR_MESSAGES: Record<string, string> = {
  SYSTEM_ACCOUNT_IMMUTABLE:
    'Akun sistem tidak dapat diubah struktur atau status aktifnya.',
  SYSTEM_FUND_IMMUTABLE:
    'Pos sistem tidak dapat dihapus atau diubah struktur utamanya.',
  SAVINGS_OPENING_USE_SUBLEDGER:
    'Saldo awal pos tabungan harus dimasukkan melalui subledger tabungan santri.',
  PERIOD_CLOSED: 'Periode fiskal tersebut sudah ditutup.',
  PENDING_APPROVAL_EXISTS:
    'Periode belum dapat ditutup karena masih ada transaksi menunggu persetujuan.',
  CATEGORY_COA_MISMATCH:
    'Arah kategori harus sesuai dengan tipe akun COA (Pemasukan ke Pendapatan, Pengeluaran ke Beban).',
  UNBALANCED_JOURNAL: 'Total Debit harus sama dengan Total Kredit.',
}
