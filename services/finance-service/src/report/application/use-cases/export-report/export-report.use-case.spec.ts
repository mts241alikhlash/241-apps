import { BadRequestException } from '@nestjs/common'
import type { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import { FinanceExcelBuilder } from '../../services/finance-excel.builder.js'
import type { GetActivityReportUseCase } from '../get-activity-report/get-activity-report.use-case.js'
import type { GetArrearsReportUseCase } from '../get-arrears-report/get-arrears-report.use-case.js'
import type { GetBalanceSheetReportUseCase } from '../get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import type { GetCashFlowReportUseCase } from '../get-cash-flow-report/get-cash-flow-report.use-case.js'
import type { GetCashbookReportUseCase } from '../get-cashbook-report/get-cashbook-report.use-case.js'
import type { GetFundCashbookReportUseCase } from '../get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import type { GetGeneralLedgerReportUseCase } from '../get-general-ledger-report/get-general-ledger-report.use-case.js'
import type { GetSavingsRecapReportUseCase } from '../get-savings-recap-report/get-savings-recap-report.use-case.js'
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
      noop as unknown as GetArrearsReportUseCase,
      noop as unknown as GetSavingsRecapReportUseCase,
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

  it('exports arrears and savings-recap to xlsx with PK header and letterhead', async () => {
    const arrearsUseCase = {
      execute: vi.fn().mockResolvedValue({
        asOfDate: new Date('2026-12-31T00:00:00.000Z'),
        items: [],
        totals: {
          payerCount: 0,
          openBillCount: 0,
          runningInstallmentRemainingCents: 0n,
          overdueAmountCents: 0n,
          totalRemainingCents: 0n,
        },
      }),
    } as unknown as GetArrearsReportUseCase

    const savingsRecapUseCase = {
      execute: vi.fn().mockResolvedValue({
        asOfDate: new Date('2026-12-31T00:00:00.000Z'),
        items: [],
        totals: {
          accountCount: 0,
          totalDepositsCents: 0n,
          totalWithdrawalsCents: 0n,
          totalSavingsLiabilityCents: 0n,
        },
      }),
    } as unknown as GetSavingsRecapReportUseCase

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
      arrearsUseCase,
      savingsRecapUseCase,
      schoolProfile,
      new FinanceExcelBuilder(),
    )

    const arrearsRes = await useCase.execute({
      reportType: 'arrears',
      format: 'xlsx',
      asOfDate: new Date('2026-12-31T00:00:00.000Z'),
      studentStatus: 'GRADUATED',
    })
    expect(arrearsUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ studentStatus: 'GRADUATED' }),
    )
    expect(arrearsRes.filename).toBe('rekap-tunggakan-piutang-2026-12-31.xlsx')
    expect(arrearsRes.buffer.subarray(0, 2).toString('utf8')).toBe('PK')

    const savingsRes = await useCase.execute({
      reportType: 'savings-recap',
      format: 'xlsx',
      asOfDate: new Date('2026-12-31T00:00:00.000Z'),
    })
    expect(savingsRes.filename).toBe('rekap-tabungan-santri-2026-12-31.xlsx')
    expect(savingsRes.buffer.subarray(0, 2).toString('utf8')).toBe('PK')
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
      noop as unknown as GetArrearsReportUseCase,
      noop as unknown as GetSavingsRecapReportUseCase,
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
