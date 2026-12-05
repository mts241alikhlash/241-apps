import ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../../platform/school-profile/school-profile.port.js'
import type { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import type { BudgetRealizationReport } from '../../../domain/entities/budget.entity.js'
import { BudgetExcelBuilder } from '../../services/budget-excel.builder.js'
import type { GetBudgetRealizationUseCase } from '../get-budget-realization/get-budget-realization.use-case.js'
import { ExportBudgetRealizationUseCase } from './export-budget-realization.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')

const PROFILE: SchoolProfile = {
  name: 'MTs Persis 241 Al-Ikhlash',
  email: 'info@mts241.sch.id',
  phone: '0262-123456',
  nsm: '121232050001',
  npsn: '20277777',
  address: 'Jl. Raya Garut No. 241',
}

const REPORT: BudgetRealizationReport = {
  plan: {
    id: 'plan-1',
    academicYearId: 'ay-1',
    name: 'RAPBM 2026/2027',
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2027-06-30T00:00:00.000Z'),
    version: 1,
    status: 'APPROVED',
    approvedBy: 'u-1',
    approvedAt: NOW,
    createdBy: 'u-1',
    createdAt: NOW,
    updatedAt: NOW,
    lines: [],
  },
  lines: [
    {
      lineId: 'line-1',
      fundId: 'fund-ppdb',
      fundCode: 'PPDB',
      fundName: 'PPDB',
      categoryId: 'cat-ppdb',
      categoryCode: 'PPDB_DAFTAR_ULANG',
      categoryName: 'Daftar Ulang PPDB',
      direction: 'INFLOW',
      plannedAmountCents: 1_500_000_00n,
      realizedAmountCents: 300_000_00n,
      remainingAmountCents: 1_200_000_00n,
      absorptionPercent: 20,
      isOverBudget: false,
      isBudgeted: true,
      note: null,
    },
  ],
  unbudgetedLines: [
    {
      lineId: null,
      fundId: 'fund-spp',
      fundCode: 'SPP',
      fundName: 'SPP',
      categoryId: 'cat-lain',
      categoryCode: 'LAINNYA',
      categoryName: 'Lainnya',
      direction: 'OUTFLOW',
      plannedAmountCents: 0n,
      realizedAmountCents: 50_000_00n,
      remainingAmountCents: -50_000_00n,
      absorptionPercent: null,
      isOverBudget: false,
      isBudgeted: false,
      note: null,
    },
  ],
  totals: {
    plannedInflowCents: 1_500_000_00n,
    realizedInflowCents: 300_000_00n,
    unbudgetedInflowCents: 0n,
    totalInflowRealizedCents: 300_000_00n,
    inflowRealizationPercent: 20,
    plannedOutflowCents: 0n,
    realizedOutflowCents: 0n,
    unbudgetedOutflowCents: 50_000_00n,
    totalOutflowRealizedCents: 50_000_00n,
    outflowAbsorptionPercent: null,
    overBudgetCategoriesCount: 0,
  },
}

describe('ExportBudgetRealizationUseCase', () => {
  it('produces valid xlsx workbook with SchoolUnit letterhead and unbudgeted lines section', async () => {
    const getRealization = {
      execute: vi.fn().mockResolvedValue(REPORT),
    } as unknown as GetBudgetRealizationUseCase
    const schoolProfile: ISchoolProfilePort = {
      getProfile: vi.fn().mockResolvedValue(PROFILE),
    }

    const useCase = new ExportBudgetRealizationUseCase(
      getRealization,
      schoolProfile,
      new BudgetExcelBuilder(),
    )

    const result = await useCase.execute('plan-1')
    expect(result.filename).toBe(
      'realisasi-rapbm-v1-2026-07-01-2027-06-30.xlsx',
    )

    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(result.buffer as unknown as ExcelJS.Buffer)
    const sheet = wb.worksheets[0]
    expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
    expect(sheet.getCell(2, 1).text).toContain('20277777')
    const texts: string[] = []
    sheet.eachRow((row) => {
      texts.push(row.getCell(1).text)
    })
    expect(texts).toContain('REALISASI DI LUAR PAGU (UNBUDGETED)')
  })
})
