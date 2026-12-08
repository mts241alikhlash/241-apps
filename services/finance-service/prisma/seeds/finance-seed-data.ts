import { randomUUID } from 'node:crypto'

export interface CoaSeedItem {
  code: string
  name: string
  type: 'ASSET' | 'LIABILITY' | 'NET_ASSET' | 'REVENUE' | 'EXPENSE'
  normalBalance: 'DEBIT' | 'CREDIT'
  restriction: 'UNRESTRICTED' | 'RESTRICTED' | null
  parentCode: string | null
  isPosting: boolean
  isSystem: boolean
}

export interface CashAccountSeedItem {
  code: string
  name: string
  type: 'CASH' | 'BANK'
  coaCode: string
  isDefault: boolean
}

export interface FundSeedItem {
  code: string
  name: string
  restriction: 'UNRESTRICTED' | 'RESTRICTED'
  kind: 'OPERATIONAL' | 'SAVINGS'
  isSystem: boolean
  sortOrder: number
}

export interface CategorySeedItem {
  fundCode: string
  code: string
  name: string
  direction: 'INFLOW' | 'OUTFLOW'
  scope: 'INTERNAL' | 'EXTERNAL' | 'GENERAL'
  coaCode: string
}

export interface FeeTypeSeedItem {
  code: string
  name: string
  fundCode: string
  categoryCode: string
  receivableCoaCode: string
  revenueCoaCode: string
  billingCycle: 'MONTHLY' | 'SEMESTER' | 'ONE_TIME'
  defaultAmount: string
}

export interface FeePackageItemSeedItem {
  feeTypeCode: string
  amount: string
  sortOrder: number
}

export interface FeePackageSeedItem {
  code: string
  name: string
  description: string | null
  maxInstallmentSemesters: number
  items: readonly FeePackageItemSeedItem[]
}

export interface FinanceSeedStore {
  account: {
    upsert: (args: {
      where: { code: string }
      create: {
        id: string
        code: string
        name: string
        type: CoaSeedItem['type']
        normalBalance: CoaSeedItem['normalBalance']
        restriction: CoaSeedItem['restriction']
        parentId: string | null
        isPosting: boolean
        isSystem: boolean
        isActive: boolean
      }
      update: {
        name: string
        type: CoaSeedItem['type']
        normalBalance: CoaSeedItem['normalBalance']
        restriction: CoaSeedItem['restriction']
        parentId: string | null
        isPosting: boolean
        isSystem: boolean
      }
    }) => Promise<{ id: string; code: string }>
  }
  cashAccount: {
    upsert: (args: {
      where: { code: string }
      create: {
        id: string
        code: string
        name: string
        type: CashAccountSeedItem['type']
        coaAccountId: string
        isDefault: boolean
        isActive: boolean
      }
      update: {
        name: string
        type: CashAccountSeedItem['type']
        coaAccountId: string
      }
    }) => Promise<{ id: string; code: string }>
  }
  fund: {
    upsert: (args: {
      where: { code: string }
      create: {
        id: string
        code: string
        name: string
        restriction: FundSeedItem['restriction']
        kind: FundSeedItem['kind']
        isSystem: boolean
        isActive: boolean
        sortOrder: number
      }
      update: {
        name: string
        restriction: FundSeedItem['restriction']
        kind: FundSeedItem['kind']
        isSystem: boolean
        sortOrder: number
      }
    }) => Promise<{ id: string; code: string }>
  }
  transactionCategory: {
    upsert: (args: {
      where: { fundId_code: { fundId: string; code: string } }
      create: {
        id: string
        fundId: string
        code: string
        name: string
        direction: CategorySeedItem['direction']
        scope: CategorySeedItem['scope']
        coaAccountId: string
        isActive: boolean
      }
      update: {
        name: string
        direction: CategorySeedItem['direction']
        scope: CategorySeedItem['scope']
        coaAccountId: string
      }
    }) => Promise<{ id: string; code: string }>
  }
  feeType: {
    upsert: (args: {
      where: { code: string }
      create: {
        id: string
        code: string
        name: string
        fundId: string
        categoryId: string
        receivableCoaId: string
        revenueCoaId: string
        billingCycle: FeeTypeSeedItem['billingCycle']
        defaultAmount: string
        isActive: boolean
      }
      update: {
        name?: string
        fundId?: string
        categoryId?: string
        receivableCoaId?: string
        revenueCoaId?: string
        billingCycle?: FeeTypeSeedItem['billingCycle']
        defaultAmount?: string
      }
    }) => Promise<{ id: string; code: string }>
  }
  feePackage: {
    upsert: (args: {
      where: { code: string }
      create: {
        id: string
        code: string
        name: string
        description: string | null
        maxInstallmentSemesters: number
        isActive: boolean
      }
      update: {
        name: string
        description: string | null
        maxInstallmentSemesters: number
      }
    }) => Promise<{ id: string; code: string }>
  }
  feePackageItem: {
    upsert: (args: {
      where: {
        feePackageId_feeTypeId: { feePackageId: string; feeTypeId: string }
      }
      create: {
        id: string
        feePackageId: string
        feeTypeId: string
        amount: string
        sortOrder: number
      }
      update: {
        amount?: string
        sortOrder?: number
      }
    }) => Promise<{ id: string }>
  }
}

export const DEFAULT_COA_ACCOUNTS: readonly CoaSeedItem[] = [
  {
    code: '1100',
    name: 'Kas dan Setara Kas',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: false,
    isSystem: true,
  },
  {
    code: '1101',
    name: 'Kas Tunai Bendahara',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: '1100',
    isPosting: true,
    isSystem: true,
  },
  {
    code: '1200',
    name: 'Piutang',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: false,
    isSystem: true,
  },
  {
    code: '1201',
    name: 'Piutang SPP',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: '1200',
    isPosting: true,
    isSystem: true,
  },
  {
    code: '1202',
    name: 'Piutang PPDB',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: '1200',
    isPosting: true,
    isSystem: true,
  },
  {
    code: '1203',
    name: 'Piutang Ujian',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: '1200',
    isPosting: true,
    isSystem: true,
  },
  {
    code: '1209',
    name: 'Piutang Santri Lainnya',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: '1200',
    isPosting: true,
    isSystem: true,
  },
  {
    code: '2101',
    name: 'Utang Titipan Tabungan Santri',
    type: 'LIABILITY',
    normalBalance: 'CREDIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '2102',
    name: 'Utang Usaha / Beban Yang Masih Harus Dibayar',
    type: 'LIABILITY',
    normalBalance: 'CREDIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '2109',
    name: 'Kewajiban Lain-lain',
    type: 'LIABILITY',
    normalBalance: 'CREDIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '3101',
    name: 'Aset Neto Tanpa Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'UNRESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '3201',
    name: 'Aset Neto Dengan Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4101',
    name: 'Pendapatan SPP',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'UNRESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4102',
    name: 'Pendapatan PPDB',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4103',
    name: 'Pendapatan Ujian',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4104',
    name: 'Penerimaan Infaq',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4105',
    name: 'Penerimaan Shodaqoh & Donasi',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4106',
    name: 'Pendapatan Dana Bantuan / BOS',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4109',
    name: 'Pendapatan Lain-lain',
    type: 'REVENUE',
    normalBalance: 'CREDIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '4901',
    name: 'Potongan & Keringanan Biaya Santri',
    type: 'REVENUE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5101',
    name: 'Beban Penggajian & Honorarium',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5102',
    name: 'Beban Pelaksanaan Ujian & Akademik',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5103',
    name: 'Beban Kegiatan & Pembinaan Lomba',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5104',
    name: 'Beban Transportasi & Perjalanan Dinas',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5105',
    name: 'Beban Perlengkapan, Seragam & Buku PPDB',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5106',
    name: 'Beban Operasional, Sarana & Gedung',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5107',
    name: 'Beban Penghapusan Piutang',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
  {
    code: '5109',
    name: 'Beban Lain-lain',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentCode: null,
    isPosting: true,
    isSystem: true,
  },
]

export const DEFAULT_CASH_ACCOUNT: CashAccountSeedItem = {
  code: 'KAS_TUNAI',
  name: 'Kas Tunai Bendahara',
  type: 'CASH',
  coaCode: '1101',
  isDefault: true,
}

export const DEFAULT_FUNDS: readonly FundSeedItem[] = [
  {
    code: 'SPP',
    name: 'SPP & Operasional',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 1,
  },
  {
    code: 'UJIAN',
    name: 'Ujian',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 2,
  },
  {
    code: 'PPDB',
    name: 'PPDB',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 3,
  },
  {
    code: 'TABUNGAN',
    name: 'Tabungan Santri',
    restriction: 'RESTRICTED',
    kind: 'SAVINGS',
    isSystem: true,
    sortOrder: 4,
  },
  {
    code: 'INFAQ',
    name: 'Infaq',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 5,
  },
  {
    code: 'SHODAQOH',
    name: 'Shodaqoh',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 6,
  },
  {
    code: 'BOS',
    name: 'Dana Bantuan / BOS',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 7,
  },
  {
    code: 'KEGIATAN',
    name: 'Kegiatan & Kesiswaan',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    isSystem: false,
    sortOrder: 8,
  },
]

export const DEFAULT_TRANSACTION_CATEGORIES: readonly CategorySeedItem[] = [
  {
    fundCode: 'UJIAN',
    code: 'UANG_UJIAN',
    name: 'Uang Ujian',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4103',
  },
  {
    fundCode: 'UJIAN',
    code: 'HONOR_PENGAWAS',
    name: 'Uang Pengawas',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'UJIAN',
    code: 'PEMBUATAN_SOAL',
    name: 'Uang Pembuatan Soal',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'UJIAN',
    code: 'PEMERIKSAAN_SOAL',
    name: 'Uang Pemeriksaan Soal',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'UJIAN',
    code: 'PELAKSANAAN_UJIAN',
    name: 'Konsumsi & Pelaksanaan Ujian',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5102',
  },
  {
    fundCode: 'PPDB',
    code: 'PENDAFTARAN_PPDB',
    name: 'Pendaftaran PPDB',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'GEDUNG_PPDB',
    name: 'Biaya Gedung',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'SERAGAM_PPDB',
    name: 'Seragam',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'BUKU_PPDB',
    name: 'Buku',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'TAARUF_PPDB',
    name: "Ta'aruf PPDB",
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'ESKUL_PPDB',
    name: 'Eskul PPDB',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4102',
  },
  {
    fundCode: 'PPDB',
    code: 'PENGADAAN_SERAGAM_BUKU',
    name: 'Pengadaan Seragam & Buku',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5105',
  },
  {
    fundCode: 'PPDB',
    code: 'KEPANITIAAN_PPDB',
    name: 'Kepanitiaan & Sosialisasi PPDB',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'PPDB',
    code: 'SARANA_PPDB',
    name: 'Sarana & Gedung PPDB',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5106',
  },
  {
    fundCode: 'SPP',
    code: 'UANG_SPP',
    name: 'Uang SPP',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4101',
  },
  {
    fundCode: 'SPP',
    code: 'PEMASUKAN_LAINNYA',
    name: 'Pemasukan Lainnya',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4109',
  },
  {
    fundCode: 'SPP',
    code: 'TRANSPORT_PERJALANAN',
    name: 'Transport Perjalanan',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5104',
  },
  {
    fundCode: 'SPP',
    code: 'PEMBINAAN_LOMBA',
    name: 'Pembinaan Perlombaan',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5103',
  },
  {
    fundCode: 'SPP',
    code: 'GAJI_HONOR_PEGAWAI',
    name: 'Gaji & Honor Pegawai',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'SPP',
    code: 'OPERASIONAL_UTILITAS',
    name: 'Operasional & Utilitas Madrasah',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5106',
  },
  {
    fundCode: 'INFAQ',
    code: 'PENERIMAAN_INFAQ',
    name: 'Penerimaan Infaq',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4104',
  },
  {
    fundCode: 'INFAQ',
    code: 'PENYALURAN_SOSIAL_INFAQ',
    name: 'Penyaluran Sosial & Kegiatan',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5103',
  },
  {
    fundCode: 'INFAQ',
    code: 'PENYALURAN_SARANA_INFAQ',
    name: 'Penyaluran Sarana & Ibadah',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5106',
  },
  {
    fundCode: 'SHODAQOH',
    code: 'PENERIMAAN_SHODAQOH',
    name: 'Penerimaan Shodaqoh & Donasi',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4105',
  },
  {
    fundCode: 'SHODAQOH',
    code: 'PENYALURAN_SHODAQOH',
    name: 'Penyaluran Shodaqoh & Bantuan',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5109',
  },
  {
    fundCode: 'SHODAQOH',
    code: 'PENYALURAN_SARANA_SHODAQOH',
    name: 'Penyaluran Sarana Sosial',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5106',
  },
  {
    fundCode: 'BOS',
    code: 'PENERIMAAN_BOS',
    name: 'Penerimaan Dana BOS',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4106',
  },
  {
    fundCode: 'BOS',
    code: 'BELANJA_HONOR_BOS',
    name: 'Honorarium BOS',
    direction: 'OUTFLOW',
    scope: 'INTERNAL',
    coaCode: '5101',
  },
  {
    fundCode: 'BOS',
    code: 'BELANJA_AKADEMIK_BOS',
    name: 'Belanja Akademik & ATK BOS',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5102',
  },
  {
    fundCode: 'BOS',
    code: 'BELANJA_OPERASIONAL_BOS',
    name: 'Belanja Operasional & Sarana BOS',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5106',
  },
  {
    fundCode: 'KEGIATAN',
    code: 'IURAN_KEGIATAN',
    name: 'Iuran Kegiatan Santri',
    direction: 'INFLOW',
    scope: 'GENERAL',
    coaCode: '4109',
  },
  {
    fundCode: 'KEGIATAN',
    code: 'BELANJA_KEGIATAN',
    name: 'Pelaksanaan Kegiatan Santri',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaCode: '5103',
  },
]

export const DEFAULT_FEE_TYPES: readonly FeeTypeSeedItem[] = [
  {
    code: 'SPP_BULANAN',
    name: 'SPP Bulanan',
    fundCode: 'SPP',
    categoryCode: 'UANG_SPP',
    receivableCoaCode: '1201',
    revenueCoaCode: '4101',
    billingCycle: 'MONTHLY',
    defaultAmount: '150000.00',
  },
  {
    code: 'PPDB_PENDAFTARAN',
    name: 'Pendaftaran PPDB',
    fundCode: 'PPDB',
    categoryCode: 'PENDAFTARAN_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '100000.00',
  },
  {
    code: 'PPDB_GEDUNG',
    name: 'Bangunan / Gedung PPDB',
    fundCode: 'PPDB',
    categoryCode: 'GEDUNG_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '900000.00',
  },
  {
    code: 'PPDB_TAARUF',
    name: "Ta'aruf PPDB",
    fundCode: 'PPDB',
    categoryCode: 'TAARUF_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '150000.00',
  },
  {
    code: 'PPDB_BUKU',
    name: 'Buku Santri PPDB',
    fundCode: 'PPDB',
    categoryCode: 'BUKU_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '200000.00',
  },
  {
    code: 'PPDB_SERAGAM',
    name: 'Seragam PPDB',
    fundCode: 'PPDB',
    categoryCode: 'SERAGAM_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '400000.00',
  },
  {
    code: 'PPDB_ESKUL',
    name: 'Eskul PPDB',
    fundCode: 'PPDB',
    categoryCode: 'ESKUL_PPDB',
    receivableCoaCode: '1202',
    revenueCoaCode: '4102',
    billingCycle: 'ONE_TIME',
    defaultAmount: '100000.00',
  },
  {
    code: 'LDKS',
    name: 'LDKS',
    fundCode: 'KEGIATAN',
    categoryCode: 'IURAN_KEGIATAN',
    receivableCoaCode: '1209',
    revenueCoaCode: '4109',
    billingCycle: 'ONE_TIME',
    defaultAmount: '250000.00',
  },
  {
    code: 'PAT',
    name: 'PAT (Penilaian Akhir Tahun)',
    fundCode: 'UJIAN',
    categoryCode: 'UANG_UJIAN',
    receivableCoaCode: '1203',
    revenueCoaCode: '4103',
    billingCycle: 'SEMESTER',
    defaultAmount: '100000.00',
  },
  {
    code: 'ASAS',
    name: 'ASAS (Asesmen Sumatif Akhir Semester)',
    fundCode: 'UJIAN',
    categoryCode: 'UANG_UJIAN',
    receivableCoaCode: '1203',
    revenueCoaCode: '4103',
    billingCycle: 'SEMESTER',
    defaultAmount: '100000.00',
  },
  {
    code: 'UJIAN_AKHIR',
    name: 'Ujian Akhir',
    fundCode: 'UJIAN',
    categoryCode: 'UANG_UJIAN',
    receivableCoaCode: '1203',
    revenueCoaCode: '4103',
    billingCycle: 'ONE_TIME',
    defaultAmount: '300000.00',
  },
  {
    code: 'UJIAN',
    name: 'Biaya Ujian Semester',
    fundCode: 'UJIAN',
    categoryCode: 'UANG_UJIAN',
    receivableCoaCode: '1203',
    revenueCoaCode: '4103',
    billingCycle: 'SEMESTER',
    defaultAmount: '100000.00',
  },
]

export const DEFAULT_FEE_PACKAGES: readonly FeePackageSeedItem[] = [
  {
    code: 'PAKET_PPDB_DAFTAR_ULANG',
    name: 'Paket Daftar Ulang PPDB',
    description:
      'Paket biaya daftar ulang PPDB meliputi gedung, seragam, dan buku.',
    maxInstallmentSemesters: 4,
    items: [
      { feeTypeCode: 'PPDB_GEDUNG', amount: '900000.00', sortOrder: 1 },
      { feeTypeCode: 'PPDB_SERAGAM', amount: '400000.00', sortOrder: 2 },
      { feeTypeCode: 'PPDB_BUKU', amount: '200000.00', sortOrder: 3 },
    ],
  },
  {
    code: 'PAKET_PPDB_LENGKAP',
    name: 'Paket Lengkap PPDB',
    description:
      "Paket lengkap PPDB meliputi pendaftaran, bangunan, ta'aruf, buku santri, seragam, dan eskul.",
    maxInstallmentSemesters: 4,
    items: [
      { feeTypeCode: 'PPDB_PENDAFTARAN', amount: '100000.00', sortOrder: 1 },
      { feeTypeCode: 'PPDB_GEDUNG', amount: '900000.00', sortOrder: 2 },
      { feeTypeCode: 'PPDB_TAARUF', amount: '150000.00', sortOrder: 3 },
      { feeTypeCode: 'PPDB_BUKU', amount: '200000.00', sortOrder: 4 },
      { feeTypeCode: 'PPDB_SERAGAM', amount: '400000.00', sortOrder: 5 },
      { feeTypeCode: 'PPDB_ESKUL', amount: '100000.00', sortOrder: 6 },
    ],
  },
]

export async function seedFinance(store: FinanceSeedStore): Promise<void> {
  const accountIds = new Map<string, string>()

  for (const item of DEFAULT_COA_ACCOUNTS.filter(
    (account) => account.parentCode === null,
  )) {
    const saved = await store.account.upsert({
      where: { code: item.code },
      create: {
        id: randomUUID(),
        code: item.code,
        name: item.name,
        type: item.type,
        normalBalance: item.normalBalance,
        restriction: item.restriction,
        parentId: null,
        isPosting: item.isPosting,
        isSystem: item.isSystem,
        isActive: true,
      },
      update: {
        name: item.name,
        type: item.type,
        normalBalance: item.normalBalance,
        restriction: item.restriction,
        parentId: null,
        isPosting: item.isPosting,
        isSystem: item.isSystem,
      },
    })
    accountIds.set(saved.code, saved.id)
  }

  for (const item of DEFAULT_COA_ACCOUNTS.filter(
    (account) => account.parentCode !== null,
  )) {
    const parentId = item.parentCode
      ? (accountIds.get(item.parentCode) ?? null)
      : null
    if (item.parentCode && !parentId) {
      throw new Error(`Missing parent COA account ${item.parentCode}`)
    }
    const saved = await store.account.upsert({
      where: { code: item.code },
      create: {
        id: randomUUID(),
        code: item.code,
        name: item.name,
        type: item.type,
        normalBalance: item.normalBalance,
        restriction: item.restriction,
        parentId,
        isPosting: item.isPosting,
        isSystem: item.isSystem,
        isActive: true,
      },
      update: {
        name: item.name,
        type: item.type,
        normalBalance: item.normalBalance,
        restriction: item.restriction,
        parentId,
        isPosting: item.isPosting,
        isSystem: item.isSystem,
      },
    })
    accountIds.set(saved.code, saved.id)
  }

  const defaultCashCoaId = accountIds.get(DEFAULT_CASH_ACCOUNT.coaCode)
  if (!defaultCashCoaId) {
    throw new Error(`Missing cash COA account ${DEFAULT_CASH_ACCOUNT.coaCode}`)
  }

  await store.cashAccount.upsert({
    where: { code: DEFAULT_CASH_ACCOUNT.code },
    create: {
      id: randomUUID(),
      code: DEFAULT_CASH_ACCOUNT.code,
      name: DEFAULT_CASH_ACCOUNT.name,
      type: DEFAULT_CASH_ACCOUNT.type,
      coaAccountId: defaultCashCoaId,
      isDefault: DEFAULT_CASH_ACCOUNT.isDefault,
      isActive: true,
    },
    update: {
      name: DEFAULT_CASH_ACCOUNT.name,
      type: DEFAULT_CASH_ACCOUNT.type,
      coaAccountId: defaultCashCoaId,
    },
  })

  const fundIds = new Map<string, string>()
  for (const fund of DEFAULT_FUNDS) {
    const saved = await store.fund.upsert({
      where: { code: fund.code },
      create: {
        id: randomUUID(),
        code: fund.code,
        name: fund.name,
        restriction: fund.restriction,
        kind: fund.kind,
        isSystem: fund.isSystem,
        isActive: true,
        sortOrder: fund.sortOrder,
      },
      update: {
        name: fund.name,
        restriction: fund.restriction,
        kind: fund.kind,
        isSystem: fund.isSystem,
        sortOrder: fund.sortOrder,
      },
    })
    fundIds.set(saved.code, saved.id)
  }

  const categoryIds = new Map<string, string>()
  for (const category of DEFAULT_TRANSACTION_CATEGORIES) {
    const fundId = fundIds.get(category.fundCode)
    const coaAccountId = accountIds.get(category.coaCode)
    if (!fundId) {
      throw new Error(`Missing fund ${category.fundCode}`)
    }
    if (!coaAccountId) {
      throw new Error(`Missing COA account ${category.coaCode}`)
    }
    const saved = await store.transactionCategory.upsert({
      where: { fundId_code: { fundId, code: category.code } },
      create: {
        id: randomUUID(),
        fundId,
        code: category.code,
        name: category.name,
        direction: category.direction,
        scope: category.scope,
        coaAccountId,
        isActive: true,
      },
      update: {
        name: category.name,
        direction: category.direction,
        scope: category.scope,
        coaAccountId,
      },
    })
    categoryIds.set(`${category.fundCode}:${category.code}`, saved.id)
  }

  const feeTypeIds = new Map<string, string>()
  for (const feeType of DEFAULT_FEE_TYPES) {
    const fundId = fundIds.get(feeType.fundCode)
    const categoryId = categoryIds.get(
      `${feeType.fundCode}:${feeType.categoryCode}`,
    )
    const receivableCoaId = accountIds.get(feeType.receivableCoaCode)
    const revenueCoaId = accountIds.get(feeType.revenueCoaCode)
    if (!fundId || !categoryId || !receivableCoaId || !revenueCoaId) {
      throw new Error(`Missing references for fee type ${feeType.code}`)
    }
    const saved = await store.feeType.upsert({
      where: { code: feeType.code },
      create: {
        id: randomUUID(),
        code: feeType.code,
        name: feeType.name,
        fundId,
        categoryId,
        receivableCoaId,
        revenueCoaId,
        billingCycle: feeType.billingCycle,
        defaultAmount: feeType.defaultAmount,
        isActive: true,
      },
      update: {},
    })
    feeTypeIds.set(saved.code, saved.id)
  }

  for (const pkg of DEFAULT_FEE_PACKAGES) {
    const savedPkg = await store.feePackage.upsert({
      where: { code: pkg.code },
      create: {
        id: randomUUID(),
        code: pkg.code,
        name: pkg.name,
        description: pkg.description,
        maxInstallmentSemesters: pkg.maxInstallmentSemesters,
        isActive: true,
      },
      update: {
        name: pkg.name,
        description: pkg.description,
        maxInstallmentSemesters: pkg.maxInstallmentSemesters,
      },
    })
    for (const item of pkg.items) {
      const feeTypeId = feeTypeIds.get(item.feeTypeCode)
      if (!feeTypeId) {
        throw new Error(`Missing fee type ${item.feeTypeCode}`)
      }
      await store.feePackageItem.upsert({
        where: {
          feePackageId_feeTypeId: { feePackageId: savedPkg.id, feeTypeId },
        },
        create: {
          id: randomUUID(),
          feePackageId: savedPkg.id,
          feeTypeId,
          amount: item.amount,
          sortOrder: item.sortOrder,
        },
        update: {},
      })
    }
  }
}
