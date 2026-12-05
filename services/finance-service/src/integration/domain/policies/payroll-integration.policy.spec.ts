import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { PayrollRunRef } from '../../../platform/payroll-runs/payroll-runs.port.js'
import {
  buildPayrollImportJournalLines,
  pickPayrollCategoryIdForFund,
  validatePayrollAllocationInputs,
  validatePayrollDeltaAndFunds,
  validatePayrollPostTarget,
  validateRecoveryAccount,
} from './payroll-integration.policy.js'
import {
  buildPayrollRunQueue,
  payrollPeriodAdvisoryLockKey,
  payrollSourceRef,
} from './payroll-queue.policy.js'

const RUN_ORIG = '11111111-1111-4111-8111-111111111101'
const RUN_ADJ = '11111111-1111-4111-8111-111111111102'
const JOURNAL_ORIG = '22222222-2222-4222-8222-222222222201'
const CASH_ID = '33333333-3333-4333-8333-333333333301'
const COA_CASH = '44444444-4444-4444-8444-444444441101'
const COA_5101 = '44444444-4444-4444-8444-444444445101'
const COA_4109 = '44444444-4444-4444-8444-444444444109'
const COA_1209 = '44444444-4444-4444-8444-444444441209'
const FUND_SPP = '55555555-5555-4555-8555-555555555501'
const FUND_BOS = '55555555-5555-4555-8555-555555555502'
const FUND_SAVINGS = '55555555-5555-4555-8555-555555555503'
const CAT_SPP_GAJI = '66666666-6666-4666-8666-666666666601'
const CAT_BOS_HONOR = '66666666-6666-4666-8666-666666666602'

const NOW = new Date('2026-12-01T00:00:00.000Z')

function makeRun(
  overrides: Partial<PayrollRunRef> & { id: string },
): PayrollRunRef {
  return {
    year: 2026,
    month: 11,
    kind: 'ORIGINAL',
    sequence: 1,
    status: 'APPROVED',
    note: null,
    approvedAt: '2026-11-29T10:00:00.000Z',
    createdAt: '2026-11-28T09:00:00.000Z',
    totals: {
      employeeCount: 40,
      gross: '150000000',
      deductions: '3000000',
      net: '147000000',
    },
    ...overrides,
  }
}

const CASH_ACCOUNT: CashAccount = {
  id: CASH_ID,
  code: 'KAS_TUNAI',
  name: 'Kas Tunai',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: COA_CASH,
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const SPP_FUND: Fund = {
  id: FUND_SPP,
  code: 'SPP',
  name: 'SPP & Operasional',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const BOS_FUND: Fund = {
  id: FUND_BOS,
  code: 'BOS',
  name: 'Dana Bantuan / BOS',
  restriction: 'RESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 7,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const SAVINGS_FUND: Fund = {
  id: FUND_SAVINGS,
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  description: null,
  isSystem: true,
  isActive: true,
  sortOrder: 4,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

describe('payroll-integration.policy', () => {
  it('computes deltaNet, superseded flag, and importedJournalId for ORIGINAL (seq 1) + first ADJUSTMENT (seq 1) + second ADJUSTMENT (seq 2)', () => {
    const orig = makeRun({
      id: RUN_ORIG,
      kind: 'ORIGINAL',
      sequence: 1,
      totals: {
        employeeCount: 40,
        gross: '150000000',
        deductions: '3000000',
        net: '147000000',
      },
    })
    const adj1 = makeRun({
      id: RUN_ADJ,
      kind: 'ADJUSTMENT',
      sequence: 1,
      totals: {
        employeeCount: 40,
        gross: '150500000',
        deductions: '3000000',
        net: '147500000',
      },
    })
    const adj2Id = '11111111-1111-4111-8111-111111111103'
    const adj2 = makeRun({
      id: adj2Id,
      kind: 'ADJUSTMENT',
      sequence: 2,
      totals: {
        employeeCount: 40,
        gross: '150800000',
        deductions: '3000000',
        net: '147800000',
      },
    })

    const posted = new Map([
      [
        payrollSourceRef(RUN_ORIG),
        {
          id: JOURNAL_ORIG,
          entryNumber: 'KK-202612-0001',
          sourceId: RUN_ORIG,
          sourceRef: payrollSourceRef(RUN_ORIG),
          cashNetOutflowCents: 147_000_000_00n,
        },
      ],
    ])

    const queue = buildPayrollRunQueue([orig, adj1], posted)

    expect(queue).toHaveLength(2)
    expect(queue[0]).toMatchObject({
      id: RUN_ADJ,
      kind: 'ADJUSTMENT',
      sequence: 1,
      superseded: false,
      postedNetCents: 147_000_000_00n,
      deltaNetCents: 500_000_00n,
      importedJournalId: null,
      importedEntryNumber: null,
    })
    expect(queue[1]).toMatchObject({
      id: RUN_ORIG,
      kind: 'ORIGINAL',
      sequence: 1,
      superseded: true,
      postedNetCents: 147_000_000_00n,
      deltaNetCents: 0n,
      importedJournalId: JOURNAL_ORIG,
      importedEntryNumber: 'KK-202612-0001',
    })

    const queueWithSecondAdj = buildPayrollRunQueue([orig, adj1, adj2], posted)
    expect(queueWithSecondAdj.map((item) => item.id)).toEqual([
      adj2Id,
      RUN_ADJ,
      RUN_ORIG,
    ])
    expect(queueWithSecondAdj.map((item) => item.superseded)).toEqual([
      false,
      true,
      true,
    ])
    expect(payrollPeriodAdvisoryLockKey(2026, 11)).toBe('payroll:2026:11')
  })

  it('rejects non-APPROVED and superseded runs (including ORIGINAL seq 1 superseded by ADJUSTMENT seq 1)', () => {
    const orig = makeRun({
      id: RUN_ORIG,
      kind: 'ORIGINAL',
      sequence: 1,
      status: 'APPROVED',
    })
    const adj1 = makeRun({
      id: RUN_ADJ,
      kind: 'ADJUSTMENT',
      sequence: 1,
      status: 'APPROVED',
    })
    const adj2 = makeRun({
      id: '11111111-1111-4111-8111-111111111103',
      kind: 'ADJUSTMENT',
      sequence: 2,
      status: 'APPROVED',
    })
    const draft = makeRun({
      id: '11111111-1111-4111-8111-111111111199',
      kind: 'ADJUSTMENT',
      status: 'DRAFT',
      sequence: 1,
    })

    expect(() => validatePayrollPostTarget([orig], 'missing-id')).toThrow(
      NotFoundException,
    )
    expect(() => validatePayrollPostTarget([draft], draft.id)).toThrow(
      ConflictException,
    )
    expect(() => validatePayrollPostTarget([orig, adj1], orig.id)).toThrow(
      ApiConflictException,
    )
    expect(() =>
      validatePayrollPostTarget([orig, adj1, adj2], adj1.id),
    ).toThrow(ApiConflictException)
    expect(() =>
      validatePayrollPostTarget([orig, draft], orig.id),
    ).not.toThrow()
  })

  it('validates allocations, rejects SAVINGS fund, duplicate fund, zero delta, and sum mismatch', () => {
    expect(() => validatePayrollAllocationInputs([])).toThrow(
      ApiBadRequestException,
    )
    expect(() =>
      validatePayrollAllocationInputs([{ fundId: FUND_SPP, amountCents: 0n }]),
    ).toThrow(ApiBadRequestException)
    expect(() =>
      validatePayrollAllocationInputs([
        { fundId: FUND_SPP, amountCents: 100_00n },
        { fundId: FUND_SPP, amountCents: 200_00n },
      ]),
    ).toThrow(ApiBadRequestException)

    const adj = makeRun({
      id: RUN_ADJ,
      kind: 'ADJUSTMENT',
      sequence: 2,
      totals: {
        employeeCount: 40,
        gross: '150500000',
        deductions: '3000000',
        net: '147500000',
      },
    })
    const fundsById = new Map([
      [FUND_SPP, SPP_FUND],
      [FUND_BOS, BOS_FUND],
      [FUND_SAVINGS, SAVINGS_FUND],
    ])

    expect(() =>
      validatePayrollDeltaAndFunds({
        targetRun: adj,
        postedEntries: [
          {
            id: JOURNAL_ORIG,
            entryNumber: 'KK-202612-0001',
            sourceId: RUN_ORIG,
            sourceRef: payrollSourceRef(RUN_ORIG),
            cashNetOutflowCents: 147_500_000_00n,
          },
        ],
        allocations: [{ fundId: FUND_SPP, amountCents: 100_00n }],
        cashAccount: CASH_ACCOUNT,
        fundsById,
      }),
    ).toThrow(ApiBadRequestException)

    expect(() =>
      validatePayrollDeltaAndFunds({
        targetRun: adj,
        postedEntries: [
          {
            id: JOURNAL_ORIG,
            entryNumber: 'KK-202612-0001',
            sourceId: RUN_ORIG,
            sourceRef: payrollSourceRef(RUN_ORIG),
            cashNetOutflowCents: 147_000_000_00n,
          },
        ],
        allocations: [{ fundId: FUND_SPP, amountCents: 499_999_00n }],
        cashAccount: CASH_ACCOUNT,
        fundsById,
      }),
    ).toThrow(ApiBadRequestException)

    expect(() =>
      validatePayrollDeltaAndFunds({
        targetRun: adj,
        postedEntries: [
          {
            id: JOURNAL_ORIG,
            entryNumber: 'KK-202612-0001',
            sourceId: RUN_ORIG,
            sourceRef: payrollSourceRef(RUN_ORIG),
            cashNetOutflowCents: 147_000_000_00n,
          },
        ],
        allocations: [{ fundId: FUND_SAVINGS, amountCents: 500_000_00n }],
        cashAccount: CASH_ACCOUNT,
        fundsById,
      }),
    ).toThrow(ApiConflictException)

    const result = validatePayrollDeltaAndFunds({
      targetRun: adj,
      postedEntries: [
        {
          id: JOURNAL_ORIG,
          entryNumber: 'KK-202612-0001',
          sourceId: RUN_ORIG,
          sourceRef: payrollSourceRef(RUN_ORIG),
          cashNetOutflowCents: 147_000_000_00n,
        },
      ],
      allocations: [
        { fundId: FUND_SPP, amountCents: 300_000_00n },
        { fundId: FUND_BOS, amountCents: 200_000_00n },
      ],
      cashAccount: CASH_ACCOUNT,
      fundsById,
    })

    expect(result.deltaNetCents).toBe(500_000_00n)
    expect(result.postedNetBeforeCents).toBe(147_000_000_00n)
  })

  it('validates recovery account and builds positive and negative PAYROLL_IMPORT journal lines', () => {
    const acc5101: Account = {
      id: COA_5101,
      code: '5101',
      name: 'Beban Penggajian & Honorarium',
      type: 'EXPENSE',
      normalBalance: 'DEBIT',
      restriction: null,
      parentId: null,
      isPosting: true,
      isSystem: true,
      isActive: true,
      deletedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
    }
    const acc4109: Account = {
      ...acc5101,
      id: COA_4109,
      code: '4109',
      name: 'Pendapatan Lain-lain',
      type: 'REVENUE',
      normalBalance: 'CREDIT',
    }
    const acc1209: Account = {
      ...acc5101,
      id: COA_1209,
      code: '1209',
      name: 'Piutang Santri Lainnya',
      type: 'ASSET',
      normalBalance: 'DEBIT',
    }

    expect(validateRecoveryAccount(acc5101, '5101').id).toBe(COA_5101)
    expect(validateRecoveryAccount(acc4109, '4109').id).toBe(COA_4109)
    expect(() => validateRecoveryAccount(null, '9999')).toThrow(
      NotFoundException,
    )
    expect(() => validateRecoveryAccount(acc1209, '1209')).toThrow(
      BadRequestException,
    )

    const sppCat: TransactionCategory = {
      id: CAT_SPP_GAJI,
      fundId: FUND_SPP,
      code: 'GAJI_HONOR_PEGAWAI',
      name: 'Gaji & Honor Pegawai',
      direction: 'OUTFLOW',
      scope: 'INTERNAL',
      coaAccountId: COA_5101,
      isActive: true,
      deletedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
    }
    const bosCat: TransactionCategory = {
      id: CAT_BOS_HONOR,
      fundId: FUND_BOS,
      code: 'BELANJA_HONOR_BOS',
      name: 'Honorarium BOS',
      direction: 'OUTFLOW',
      scope: 'INTERNAL',
      coaAccountId: COA_5101,
      isActive: true,
      deletedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
    }

    expect(pickPayrollCategoryIdForFund([sppCat], acc5101, FUND_SPP)).toBe(
      CAT_SPP_GAJI,
    )
    expect(pickPayrollCategoryIdForFund([sppCat], acc4109, FUND_SPP)).toBeNull()

    const run = makeRun({ id: RUN_ADJ, kind: 'ADJUSTMENT', sequence: 2 })
    const positiveLines = buildPayrollImportJournalLines({
      run,
      deltaNetCents: 500_000_00n,
      cashCoaAccountId: COA_CASH,
      contraAccountId: COA_5101,
      allocations: [
        { fund: SPP_FUND, amountCents: 300_000_00n, categoryId: CAT_SPP_GAJI },
        { fund: BOS_FUND, amountCents: 200_000_00n, categoryId: bosCat.id },
      ],
    })
    expect(positiveLines).toHaveLength(4)
    expect(positiveLines[0]).toMatchObject({
      accountId: COA_5101,
      fundId: FUND_SPP,
      categoryId: CAT_SPP_GAJI,
      debitCents: 300_000_00n,
      creditCents: 0n,
    })
    expect(positiveLines[1]).toMatchObject({
      accountId: COA_CASH,
      fundId: FUND_SPP,
      debitCents: 0n,
      creditCents: 300_000_00n,
    })

    const negativeLines = buildPayrollImportJournalLines({
      run,
      deltaNetCents: -200_000_00n,
      cashCoaAccountId: COA_CASH,
      contraAccountId: COA_5101,
      allocations: [
        { fund: SPP_FUND, amountCents: 200_000_00n, categoryId: CAT_SPP_GAJI },
      ],
    })
    expect(negativeLines).toEqual([
      {
        accountId: COA_CASH,
        fundId: FUND_SPP,
        debitCents: 200_000_00n,
        creditCents: 0n,
        memo: 'Penyesuaian turun gaji 2026-11 (SPP)',
      },
      {
        accountId: COA_5101,
        fundId: FUND_SPP,
        categoryId: CAT_SPP_GAJI,
        debitCents: 0n,
        creditCents: 200_000_00n,
        memo: 'Penyesuaian turun gaji 2026-11 (SPP)',
      },
    ])
  })
})
