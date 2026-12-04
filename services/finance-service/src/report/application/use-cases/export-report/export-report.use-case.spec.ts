import { BadRequestException } from '@nestjs/common'
import type { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import { FinanceExcelBuilder } from '../../services/finance-excel.builder.js'
import type { GetActivityReportUseCase } from '../get-activity-report/get-activity-report.use-case.js'
import type { GetBalanceSheetReportUseCase } from '../get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import type { GetCashFlowReportUseCase } from '../get-cash-flow-report/get-cash-flow-report.use-case.js'
import type { GetCashbookReportUseCase } from '../get-cashbook-report/get-cashbook-report.use-case.js'
import type { GetFundCashbookReportUseCase } from '../get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import type { GetGeneralLedgerReportUseCase } from '../get-general-ledger-report/get-general-ledger-report.use-case.js'
import type { GetTrialBalanceReportUseCase } from '../get-trial-balance-report/get-trial-balance-report.use-case.js'
import { ExportReportUseCase } from './export-report.use-case.js'

describe('ExportReportUseCase', () => {
  const noop = { execute: vi.fn() }

  it('exports trial-balance with school letterhead and falls back when profile is null', async () => {
    const trialBalanceUseCase = {
      execute: vi.fn().mockResolvedValue({
        fromDate: null,
        asOfDate: new Date('2026-12-31T00:00:00.000Z'),
        fundId: null,
        rows: [],
        totalOpeningDebitCents: 0n,
        totalOpeningCreditCents: 0n,
        totalPeriodDebitCents: 0n,
        totalPeriodCreditCents: 0n,
        totalDebitCents: 0n,
        totalCreditCents: 0n,
        isBalanced: true,
      }),
    } as unknown as GetTrialBalanceReportUseCase

    const schoolProfile = {
      getProfile: vi.fn().mockResolvedValue(null),
    } as unknown as ISchoolProfilePort

    const useCase = new ExportReportUseCase(
      noop as unknown as GetCashbookReportUseCase,
      noop as unknown as GetFundCashbookReportUseCase,
      noop as unknown as GetGeneralLedgerReportUseCase,
      trialBalanceUseCase,
      noop as unknown as GetActivityReportUseCase,
      noop as unknown as GetBalanceSheetReportUseCase,
      noop as unknown as GetCashFlowReportUseCase,
      schoolProfile,
      new FinanceExcelBuilder(),
    )

    const result = await useCase.execute({
      reportType: 'trial-balance',
      format: 'xlsx',
      asOfDate: new Date('2026-12-31T00:00:00.000Z'),
    })

    expect(result.filename).toBe('neraca-saldo-2026-12-31.xlsx')
    expect(Buffer.isBuffer(result.buffer)).toBe(true)
    expect(result.buffer.subarray(0, 2).toString('utf8')).toBe('PK')
  })

  it('rejects unsupported report type', async () => {
    const schoolProfile = {
      getProfile: vi.fn().mockResolvedValue(null),
    } as unknown as ISchoolProfilePort

    const useCase = new ExportReportUseCase(
      noop as unknown as GetCashbookReportUseCase,
      noop as unknown as GetFundCashbookReportUseCase,
      noop as unknown as GetGeneralLedgerReportUseCase,
      noop as unknown as GetTrialBalanceReportUseCase,
      noop as unknown as GetActivityReportUseCase,
      noop as unknown as GetBalanceSheetReportUseCase,
      noop as unknown as GetCashFlowReportUseCase,
      schoolProfile,
      new FinanceExcelBuilder(),
    )

    await expect(
      useCase.execute({
        reportType: 'unknown-type',
        format: 'xlsx',
      }),
    ).rejects.toThrow(BadRequestException)
  })
})
