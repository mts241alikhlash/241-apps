import { NotFoundException } from '@nestjs/common'
import ExcelJS from 'exceljs'
import type { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import type {
  BudgetPlanRecord,
  CashRealizationAggregateRow,
} from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { BudgetExcelBuilder } from '../../services/budget-excel.builder.js'
import { ExportBudgetRealizationUseCase } from '../export-budget-realization/export-budget-realization.use-case.js'
import { GetBudgetRealizationUseCase } from './get-budget-realization.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')

const PLAN: BudgetPlanRecord = {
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
      id: 'line-ppdb',
      budgetPlanId: 'plan-1',
      fundId: 'fund-ppdb',
      categoryId: 'cat-ppdb',
      plannedAmountCents: 1_500_000_00n,
      note: 'Paket PPDB',
      createdAt: NOW,
      updatedAt: NOW,
      fundCode: 'PPDB',
      fundName: 'PPDB',
      fundKind: 'OPERATIONAL',
      fundRestriction: 'UNRESTRICTED',
      categoryCode: 'PPDB_DAFTAR_ULANG',
      categoryName: 'Daftar Ulang PPDB',
      categoryDirection: 'INFLOW',
    },
    {
      id: 'line-spp',
      budgetPlanId: 'plan-1',
      fundId: 'fund-spp',
      categoryId: 'cat-atk',
      plannedAmountCents: 200_000_00n,
      note: 'ATK',
      createdAt: NOW,
      updatedAt: NOW,
      fundCode: 'SPP',
      fundName: 'SPP',
      fundKind: 'OPERATIONAL',
      fundRestriction: 'UNRESTRICTED',
      categoryCode: 'ATK',
      categoryName: 'Pembelian ATK',
      categoryDirection: 'OUTFLOW',
    },
  ],
}

const AGGREGATES: CashRealizationAggregateRow[] = [
  {
    fundId: 'fund-ppdb',
    fundCode: 'PPDB',
    fundName: 'PPDB',
    fundKind: 'OPERATIONAL',
    fundRestriction: 'UNRESTRICTED',
    categoryId: 'cat-ppdb',
    categoryCode: 'PPDB_DAFTAR_ULANG',
    categoryName: 'Daftar Ulang PPDB',
    categoryDirection: 'INFLOW',
    inflowRealizedCents: 300_000_00n,
    outflowRealizedCents: 0n,
  },
  {
    fundId: 'fund-spp',
    fundCode: 'SPP',
    fundName: 'SPP',
    fundKind: 'OPERATIONAL',
    fundRestriction: 'UNRESTRICTED',
    categoryId: 'cat-atk',
    categoryCode: 'ATK',
    categoryName: 'Pembelian ATK',
    categoryDirection: 'OUTFLOW',
    inflowRealizedCents: 0n,
    outflowRealizedCents: 250_000_00n,
  },
]

describe('GetBudgetRealizationUseCase & ExportBudgetRealizationUseCase', () => {
  it('returns cash-basis realization and exports valid xlsx with SchoolUnit letterhead', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(PLAN),
      readCashRealization: vi.fn().mockResolvedValue(AGGREGATES),
    } as unknown as IBudgetPlanRepository

    const schoolProfile: ISchoolProfilePort = {
      getProfile: vi.fn().mockResolvedValue({
        name: 'MTs Persis 241 Al-Ikhlash',
        email: 'info@mts241.sch.id',
        phone: '0262-123456',
        nsm: '121232050001',
        npsn: '20277777',
        address: 'Jl. Raya Garut No. 241',
      }),
    }

    const getRealization = new GetBudgetRealizationUseCase(repo)
    const exportRealization = new ExportBudgetRealizationUseCase(
      getRealization,
      schoolProfile,
      new BudgetExcelBuilder(),
    )

    const report = await getRealization.execute('plan-1')
    expect(report.totals.realizedInflowCents).toBe(300_000_00n)
    expect(report.totals.realizedOutflowCents).toBe(250_000_00n)
    expect(report.totals.overBudgetCategoriesCount).toBe(1)

    const exported = await exportRealization.execute('plan-1')
    expect(exported.filename).toBe(
      'realisasi-rapbm-v1-2026-07-01-2027-06-30.xlsx',
    )
    expect(exported.mimeType).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )

    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(exported.buffer as unknown as ExcelJS.Buffer)
    const sheet = wb.worksheets[0]
    expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
    expect(sheet.getCell(2, 1).text).toContain('20277777')
    expect(sheet.getCell(3, 1).text).toContain('REALISASI ANGGARAN')

    vi.mocked(repo.findById).mockResolvedValueOnce(null)
    await expect(getRealization.execute('missing')).rejects.toThrow(
      NotFoundException,
    )
  })
})
