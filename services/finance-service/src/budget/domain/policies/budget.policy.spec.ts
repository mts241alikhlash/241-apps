import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type {
  BudgetPlanRecord,
  CashRealizationAggregateRow,
} from '../entities/budget.entity.js'
import {
  buildBudgetRealizationReport,
  computeAbsorptionPercent,
  summarizeActiveBudgetOutflows,
} from './budget-realization.policy.js'
import {
  assertApprovableBudgetPlan,
  assertBudgetLineInputs,
  assertRevisableBudgetPlan,
  assertValidDateRange,
  validateResolvedBudgetLines,
} from './budget.policy.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')

const FUND_PPDB: Fund = {
  id: 'fund-ppdb',
  code: 'PPDB',
  name: 'Penerimaan Peserta Didik Baru',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 3,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const FUND_SPP: Fund = {
  ...FUND_PPDB,
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP & Operasional',
  sortOrder: 1,
}

const FUND_SAVINGS: Fund = {
  ...FUND_PPDB,
  id: 'fund-tab',
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  isSystem: true,
}

const CAT_PPDB_IN: TransactionCategory = {
  id: 'cat-ppdb-in',
  fundId: 'fund-ppdb',
  code: 'PPDB_DAFTAR_ULANG',
  name: 'Daftar Ulang PPDB',
  direction: 'INFLOW',
  scope: 'EXTERNAL',
  coaAccountId: 'coa-4102',
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CAT_SPP_OUT: TransactionCategory = {
  id: 'cat-spp-out',
  fundId: 'fund-spp',
  code: 'OPERASIONAL_UTILITAS',
  name: 'Listrik & Internet',
  direction: 'OUTFLOW',
  scope: 'EXTERNAL',
  coaAccountId: 'coa-5106',
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

describe('budget.policy', () => {
  it('validates date ranges, duplicate lines, non-positive amounts, SAVINGS funds, and category fund ownership', () => {
    expect(() => assertValidDateRange(END, START)).toThrow(BadRequestException)
    expect(() => assertValidDateRange(START, START)).toThrow(
      BadRequestException,
    )

    expect(() => assertBudgetLineInputs([])).toThrow(BadRequestException)
    expect(() =>
      assertBudgetLineInputs([
        {
          fundId: 'fund-ppdb',
          categoryId: 'cat-ppdb-in',
          plannedAmountCents: 0n,
        },
      ]),
    ).toThrow(BadRequestException)
    expect(() =>
      assertBudgetLineInputs([
        {
          fundId: 'fund-ppdb',
          categoryId: 'cat-ppdb-in',
          plannedAmountCents: 100_000_00n,
        },
        {
          fundId: 'fund-ppdb',
          categoryId: 'cat-ppdb-in',
          plannedAmountCents: 200_000_00n,
        },
      ]),
    ).toThrow(BadRequestException)

    const fundsById = new Map<string, Fund>([
      [FUND_PPDB.id, FUND_PPDB],
      [FUND_SPP.id, FUND_SPP],
      [FUND_SAVINGS.id, FUND_SAVINGS],
    ])
    const categoriesById = new Map<string, TransactionCategory>([
      [CAT_PPDB_IN.id, CAT_PPDB_IN],
      [CAT_SPP_OUT.id, CAT_SPP_OUT],
    ])

    expect(() =>
      validateResolvedBudgetLines(
        [
          {
            fundId: FUND_SAVINGS.id,
            categoryId: CAT_PPDB_IN.id,
            plannedAmountCents: 100_000_00n,
          },
        ],
        fundsById,
        categoriesById,
      ),
    ).toThrow(ConflictException)

    expect(() =>
      validateResolvedBudgetLines(
        [
          {
            fundId: FUND_SPP.id,
            categoryId: CAT_PPDB_IN.id,
            plannedAmountCents: 100_000_00n,
          },
        ],
        fundsById,
        categoriesById,
      ),
    ).toThrow(BadRequestException)

    expect(() =>
      validateResolvedBudgetLines(
        [
          {
            fundId: 'missing',
            categoryId: CAT_PPDB_IN.id,
            plannedAmountCents: 100_000_00n,
          },
        ],
        fundsById,
        categoriesById,
      ),
    ).toThrow(NotFoundException)
  })

  it('rejects approving non-DRAFT or empty plan and revising non-APPROVED plan', () => {
    const emptyDraft: BudgetPlanRecord = {
      id: 'plan-1',
      academicYearId: 'ay-1',
      name: 'RAPBM 2026/2027',
      startDate: START,
      endDate: END,
      version: 1,
      status: 'DRAFT',
      approvedBy: null,
      approvedAt: null,
      createdBy: 'u-1',
      createdAt: NOW,
      updatedAt: NOW,
      lines: [],
    }

    expect(() => assertApprovableBudgetPlan(emptyDraft)).toThrow(
      BadRequestException,
    )
    expect(() =>
      assertApprovableBudgetPlan({ ...emptyDraft, status: 'APPROVED' }),
    ).toThrow(ConflictException)
    expect(() => assertRevisableBudgetPlan(emptyDraft)).toThrow(
      ConflictException,
    )
  })

  it('computes cash-basis inflow realization, outflow absorption, over-budget flags, and unbudgeted items', () => {
    const plan: BudgetPlanRecord = {
      id: 'plan-1',
      academicYearId: 'ay-1',
      name: 'RAPBM 2026/2027',
      startDate: START,
      endDate: END,
      version: 1,
      status: 'APPROVED',
      approvedBy: 'u-1',
      approvedAt: NOW,
      createdBy: 'u-1',
      createdAt: NOW,
      updatedAt: NOW,
      lines: [
        {
          id: 'line-in',
          budgetPlanId: 'plan-1',
          fundId: FUND_PPDB.id,
          categoryId: CAT_PPDB_IN.id,
          plannedAmountCents: 1_500_000_00n,
          note: 'Target daftar ulang PPDB',
          createdAt: NOW,
          updatedAt: NOW,
          fundCode: FUND_PPDB.code,
          fundName: FUND_PPDB.name,
          fundKind: FUND_PPDB.kind,
          fundRestriction: FUND_PPDB.restriction,
          categoryCode: CAT_PPDB_IN.code,
          categoryName: CAT_PPDB_IN.name,
          categoryDirection: 'INFLOW',
        },
        {
          id: 'line-out',
          budgetPlanId: 'plan-1',
          fundId: FUND_SPP.id,
          categoryId: CAT_SPP_OUT.id,
          plannedAmountCents: 300_000_00n,
          note: 'Pagu listrik',
          createdAt: NOW,
          updatedAt: NOW,
          fundCode: FUND_SPP.code,
          fundName: FUND_SPP.name,
          fundKind: FUND_SPP.kind,
          fundRestriction: FUND_SPP.restriction,
          categoryCode: CAT_SPP_OUT.code,
          categoryName: CAT_SPP_OUT.name,
          categoryDirection: 'OUTFLOW',
        },
      ],
    }

    const aggregates: CashRealizationAggregateRow[] = [
      {
        fundId: FUND_PPDB.id,
        fundCode: FUND_PPDB.code,
        fundName: FUND_PPDB.name,
        fundKind: FUND_PPDB.kind,
        fundRestriction: FUND_PPDB.restriction,
        categoryId: CAT_PPDB_IN.id,
        categoryCode: CAT_PPDB_IN.code,
        categoryName: CAT_PPDB_IN.name,
        categoryDirection: 'INFLOW',
        inflowRealizedCents: 300_000_00n,
        outflowRealizedCents: 0n,
      },
      {
        fundId: FUND_SPP.id,
        fundCode: FUND_SPP.code,
        fundName: FUND_SPP.name,
        fundKind: FUND_SPP.kind,
        fundRestriction: FUND_SPP.restriction,
        categoryId: CAT_SPP_OUT.id,
        categoryCode: CAT_SPP_OUT.code,
        categoryName: CAT_SPP_OUT.name,
        categoryDirection: 'OUTFLOW',
        inflowRealizedCents: 0n,
        outflowRealizedCents: 450_000_00n,
      },
      {
        fundId: FUND_SPP.id,
        fundCode: FUND_SPP.code,
        fundName: FUND_SPP.name,
        fundKind: FUND_SPP.kind,
        fundRestriction: FUND_SPP.restriction,
        categoryId: 'cat-unbudgeted',
        categoryCode: 'LAINNYA',
        categoryName: 'Pemasukan Lainnya',
        categoryDirection: 'INFLOW',
        inflowRealizedCents: 50_000_00n,
        outflowRealizedCents: 0n,
      },
    ]

    const report = buildBudgetRealizationReport(plan, aggregates)
    expect(report.lines[0]).toMatchObject({
      lineId: 'line-in',
      plannedAmountCents: 1_500_000_00n,
      realizedAmountCents: 300_000_00n,
      remainingAmountCents: 1_200_000_00n,
      absorptionPercent: 20,
      isOverBudget: false,
      isBudgeted: true,
    })
    expect(report.lines[1]).toMatchObject({
      lineId: 'line-out',
      plannedAmountCents: 300_000_00n,
      realizedAmountCents: 450_000_00n,
      remainingAmountCents: -150_000_00n,
      absorptionPercent: 150,
      isOverBudget: true,
      isBudgeted: true,
    })
    expect(report.unbudgetedLines).toHaveLength(1)
    expect(report.unbudgetedLines[0]).toMatchObject({
      lineId: null,
      categoryId: 'cat-unbudgeted',
      plannedAmountCents: 0n,
      realizedAmountCents: 50_000_00n,
      isBudgeted: false,
    })
    expect(report.totals).toEqual({
      plannedInflowCents: 1_500_000_00n,
      realizedInflowCents: 300_000_00n,
      unbudgetedInflowCents: 50_000_00n,
      totalInflowRealizedCents: 350_000_00n,
      inflowRealizationPercent: 20,
      plannedOutflowCents: 300_000_00n,
      realizedOutflowCents: 450_000_00n,
      unbudgetedOutflowCents: 0n,
      totalOutflowRealizedCents: 450_000_00n,
      outflowAbsorptionPercent: 150,
      overBudgetCategoriesCount: 1,
    })

    expect(summarizeActiveBudgetOutflows(plan, aggregates)).toEqual({
      activeBudgetAbsorptionPercent: 150,
      overBudgetCategoriesCount: 1,
    })
    expect(computeAbsorptionPercent(1_000_000_00n, 3_000_000_00n)).toBe(33.33)
    expect(computeAbsorptionPercent(100_00n, 0n)).toBeNull()
  })
})
