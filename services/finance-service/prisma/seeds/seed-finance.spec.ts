import {
  DEFAULT_CASH_ACCOUNT,
  DEFAULT_COA_ACCOUNTS,
  DEFAULT_FEE_PACKAGES,
  DEFAULT_FEE_TYPES,
  DEFAULT_FUNDS,
  DEFAULT_TRANSACTION_CATEGORIES,
  seedFinance,
  type FinanceSeedStore,
} from './finance-seed-data.js'

function createFakeStore(): FinanceSeedStore & {
  accounts: { id: string; code: string; parentId: string | null }[]
  cashAccounts: { id: string; code: string; coaAccountId: string }[]
  funds: { id: string; code: string }[]
  categories: { id: string; fundId: string; code: string }[]
  feeTypes: {
    id: string
    code: string
    fundId: string
    categoryId: string
    receivableCoaId: string
    revenueCoaId: string
    billingCycle: string
    defaultAmount: string
  }[]
  feePackages: {
    id: string
    code: string
    maxInstallmentSemesters: number
  }[]
  feePackageItems: {
    id: string
    feePackageId: string
    feeTypeId: string
    amount: string
    sortOrder: number
  }[]
} {
  let seq = 0
  const nextId = () => `id-${++seq}`
  const accounts: {
    id: string
    code: string
    name: string
    type: string
    normalBalance: string
    restriction: string | null
    parentId: string | null
    isPosting: boolean
    isSystem: boolean
  }[] = []
  const cashAccounts: {
    id: string
    code: string
    name: string
    type: string
    coaAccountId: string
    isDefault: boolean
  }[] = []
  const funds: {
    id: string
    code: string
    name: string
    restriction: string
    kind: string
    isSystem: boolean
    sortOrder: number
  }[] = []
  const categories: {
    id: string
    fundId: string
    code: string
    name: string
    direction: string
    scope: string
    coaAccountId: string
  }[] = []
  const feeTypes: {
    id: string
    code: string
    name: string
    fundId: string
    categoryId: string
    receivableCoaId: string
    revenueCoaId: string
    billingCycle: string
    defaultAmount: string
  }[] = []
  const feePackages: {
    id: string
    code: string
    name: string
    description: string | null
    maxInstallmentSemesters: number
  }[] = []
  const feePackageItems: {
    id: string
    feePackageId: string
    feeTypeId: string
    amount: string
    sortOrder: number
  }[] = []

  return {
    accounts,
    cashAccounts,
    funds,
    categories,
    feeTypes,
    feePackages,
    feePackageItems,
    account: {
      upsert: ({ where, create, update }) => {
        const existing = accounts.find((a) => a.code === where.code)
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          code: create.code,
          name: create.name,
          type: create.type,
          normalBalance: create.normalBalance,
          restriction: create.restriction ?? null,
          parentId: create.parentId ?? null,
          isPosting: create.isPosting,
          isSystem: create.isSystem,
        }
        accounts.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    cashAccount: {
      upsert: ({ where, create, update }) => {
        const existing = cashAccounts.find((c) => c.code === where.code)
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          code: create.code,
          name: create.name,
          type: create.type,
          coaAccountId: create.coaAccountId,
          isDefault: create.isDefault,
        }
        cashAccounts.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    fund: {
      upsert: ({ where, create, update }) => {
        const existing = funds.find((f) => f.code === where.code)
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          code: create.code,
          name: create.name,
          restriction: create.restriction,
          kind: create.kind,
          isSystem: create.isSystem,
          sortOrder: create.sortOrder,
        }
        funds.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    transactionCategory: {
      upsert: ({ where, create, update }) => {
        const existing = categories.find(
          (c) =>
            c.fundId === where.fundId_code.fundId &&
            c.code === where.fundId_code.code,
        )
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          fundId: create.fundId,
          code: create.code,
          name: create.name,
          direction: create.direction,
          scope: create.scope,
          coaAccountId: create.coaAccountId,
        }
        categories.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    feeType: {
      upsert: ({ where, create, update }) => {
        const existing = feeTypes.find((f) => f.code === where.code)
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          code: create.code,
          name: create.name,
          fundId: create.fundId,
          categoryId: create.categoryId,
          receivableCoaId: create.receivableCoaId,
          revenueCoaId: create.revenueCoaId,
          billingCycle: create.billingCycle,
          defaultAmount: create.defaultAmount,
        }
        feeTypes.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    feePackage: {
      upsert: ({ where, create, update }) => {
        const existing = feePackages.find((p) => p.code === where.code)
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id, code: existing.code })
        }
        const created = {
          id: nextId(),
          code: create.code,
          name: create.name,
          description: create.description ?? null,
          maxInstallmentSemesters: create.maxInstallmentSemesters,
        }
        feePackages.push(created)
        return Promise.resolve({ id: created.id, code: created.code })
      },
    },
    feePackageItem: {
      upsert: ({ where, create, update }) => {
        const existing = feePackageItems.find(
          (item) =>
            item.feePackageId === where.feePackageId_feeTypeId.feePackageId &&
            item.feeTypeId === where.feePackageId_feeTypeId.feeTypeId,
        )
        if (existing) {
          Object.assign(existing, update)
          return Promise.resolve({ id: existing.id })
        }
        const created = {
          id: nextId(),
          feePackageId: create.feePackageId,
          feeTypeId: create.feeTypeId,
          amount: create.amount,
          sortOrder: create.sortOrder,
        }
        feePackageItems.push(created)
        return Promise.resolve({ id: created.id })
      },
    },
  }
}

describe('finance seed integrity', () => {
  it('defines the 28 standard ISAK 35 COA accounts with valid hierarchy and balances', () => {
    expect(DEFAULT_COA_ACCOUNTS).toHaveLength(28)

    const byCode = new Map(DEFAULT_COA_ACCOUNTS.map((a) => [a.code, a]))
    expect(byCode.size).toBe(28)

    expect(byCode.get('1100')?.isPosting).toBe(false)
    expect(byCode.get('1200')?.isPosting).toBe(false)
    expect(byCode.get('1101')?.parentCode).toBe('1100')
    expect(byCode.get('4901')?.type).toBe('REVENUE')
    expect(byCode.get('4901')?.normalBalance).toBe('DEBIT')
    expect(byCode.get('3101')?.restriction).toBe('UNRESTRICTED')
    expect(byCode.get('3201')?.restriction).toBe('RESTRICTED')

    for (const account of DEFAULT_COA_ACCOUNTS) {
      if (account.parentCode !== null) {
        const parent = byCode.get(account.parentCode)
        expect(parent).toBeDefined()
        expect(parent?.isPosting).toBe(false)
      }
    }
  })

  it('defines the default KAS_TUNAI cash account linked to 1101 and all 8 funds', () => {
    const byCode = new Map(DEFAULT_COA_ACCOUNTS.map((a) => [a.code, a]))
    expect(DEFAULT_CASH_ACCOUNT.code).toBe('KAS_TUNAI')
    expect(DEFAULT_CASH_ACCOUNT.coaCode).toBe('1101')
    expect(DEFAULT_CASH_ACCOUNT.isDefault).toBe(true)
    expect(byCode.get(DEFAULT_CASH_ACCOUNT.coaCode)?.isPosting).toBe(true)

    expect(DEFAULT_FUNDS.map((f) => f.code)).toEqual([
      'SPP',
      'UJIAN',
      'PPDB',
      'TABUNGAN',
      'INFAQ',
      'SHODAQOH',
      'BOS',
      'KEGIATAN',
    ])
    const savings = DEFAULT_FUNDS.find((f) => f.code === 'TABUNGAN')
    expect(savings?.kind).toBe('SAVINGS')
    expect(savings?.isSystem).toBe(true)
  })

  it('maps every default category to an existing fund and matching REVENUE or EXPENSE posting COA', () => {
    const coaByCode = new Map(DEFAULT_COA_ACCOUNTS.map((a) => [a.code, a]))
    const fundCodes = new Set(DEFAULT_FUNDS.map((f) => f.code))
    const uniquePairs = new Set<string>()

    expect(DEFAULT_TRANSACTION_CATEGORIES.length).toBeGreaterThan(0)

    for (const category of DEFAULT_TRANSACTION_CATEGORIES) {
      expect(fundCodes.has(category.fundCode)).toBe(true)
      const pair = `${category.fundCode}:${category.code}`
      expect(uniquePairs.has(pair)).toBe(false)
      uniquePairs.add(pair)

      const coa = coaByCode.get(category.coaCode)
      expect(coa).toBeDefined()
      expect(coa?.isPosting).toBe(true)
      const expectedType =
        category.direction === 'INFLOW' ? 'REVENUE' : 'EXPENSE'
      expect(coa?.type).toBe(expectedType)
    }
  })

  it('defines default fee types and PPDB packages including PAKET_PPDB_LENGKAP', () => {
    const coaByCode = new Map(DEFAULT_COA_ACCOUNTS.map((a) => [a.code, a]))
    const categoryKeys = new Set(
      DEFAULT_TRANSACTION_CATEGORIES.filter(
        (c) => c.direction === 'INFLOW',
      ).map((c) => `${c.fundCode}:${c.code}`),
    )

    expect(DEFAULT_FEE_TYPES.map((f) => f.code)).toEqual([
      'SPP_BULANAN',
      'PPDB_PENDAFTARAN',
      'PPDB_GEDUNG',
      'PPDB_TAARUF',
      'PPDB_BUKU',
      'PPDB_SERAGAM',
      'PPDB_ESKUL',
      'LDKS',
      'PAT',
      'ASAS',
      'UJIAN_AKHIR',
      'UJIAN',
    ])

    for (const feeType of DEFAULT_FEE_TYPES) {
      expect(
        categoryKeys.has(`${feeType.fundCode}:${feeType.categoryCode}`),
      ).toBe(true)
      const receivable = coaByCode.get(feeType.receivableCoaCode)
      const revenue = coaByCode.get(feeType.revenueCoaCode)
      expect(receivable?.type).toBe('ASSET')
      expect(receivable?.isPosting).toBe(true)
      expect(revenue?.type).toBe('REVENUE')
      expect(revenue?.isPosting).toBe(true)
    }

    const ppdbPkg = DEFAULT_FEE_PACKAGES.find(
      (p) => p.code === 'PAKET_PPDB_DAFTAR_ULANG',
    )
    expect(ppdbPkg).toBeDefined()
    expect(ppdbPkg?.maxInstallmentSemesters).toBe(4)
    expect(ppdbPkg?.items.map((i) => i.feeTypeCode)).toEqual([
      'PPDB_GEDUNG',
      'PPDB_SERAGAM',
      'PPDB_BUKU',
    ])
    const total = ppdbPkg?.items.reduce((sum, i) => sum + Number(i.amount), 0)
    expect(total).toBe(1_500_000)

    const fullPpdbPkg = DEFAULT_FEE_PACKAGES.find(
      (p) => p.code === 'PAKET_PPDB_LENGKAP',
    )
    expect(fullPpdbPkg).toBeDefined()
    expect(fullPpdbPkg?.maxInstallmentSemesters).toBe(4)
    expect(fullPpdbPkg?.items.map((i) => i.feeTypeCode)).toEqual([
      'PPDB_PENDAFTARAN',
      'PPDB_GEDUNG',
      'PPDB_TAARUF',
      'PPDB_BUKU',
      'PPDB_SERAGAM',
      'PPDB_ESKUL',
    ])
  })

  it('seeds idempotently across repeated runs and preserves customized fee amounts', async () => {
    const store = createFakeStore()

    await seedFinance(store)
    const spp = store.feeTypes.find((f) => f.code === 'SPP_BULANAN')!
    spp.defaultAmount = '225000.00'
    const firstPkgItem = store.feePackageItems[0]
    if (!firstPkgItem) throw new Error('Expected seeded package item')
    firstPkgItem.amount = '999000.00'

    await seedFinance(store)

    expect(store.accounts).toHaveLength(28)
    expect(store.cashAccounts).toHaveLength(1)
    expect(store.funds).toHaveLength(8)
    expect(store.categories).toHaveLength(DEFAULT_TRANSACTION_CATEGORIES.length)
    expect(store.feeTypes).toHaveLength(12)
    expect(store.feePackages).toHaveLength(2)
    expect(store.feePackageItems).toHaveLength(9)
    expect(
      store.feeTypes.find((f) => f.code === 'SPP_BULANAN')?.defaultAmount,
    ).toBe('225000.00')
    expect(store.feePackageItems[0]?.amount).toBe('999000.00')
  })
})
