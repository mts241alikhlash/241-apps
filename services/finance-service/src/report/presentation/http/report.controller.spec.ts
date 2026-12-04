import { StreamableFile } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Response } from 'express'
import type { ExportReportUseCase } from '../../application/use-cases/export-report/export-report.use-case.js'
import type { GetActivityReportUseCase } from '../../application/use-cases/get-activity-report/get-activity-report.use-case.js'
import type { GetBalanceSheetReportUseCase } from '../../application/use-cases/get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import type { GetCashFlowReportUseCase } from '../../application/use-cases/get-cash-flow-report/get-cash-flow-report.use-case.js'
import type { GetCashbookReportUseCase } from '../../application/use-cases/get-cashbook-report/get-cashbook-report.use-case.js'
import type { GetFundCashbookReportUseCase } from '../../application/use-cases/get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import type { GetGeneralLedgerReportUseCase } from '../../application/use-cases/get-general-ledger-report/get-general-ledger-report.use-case.js'
import type { GetTrialBalanceReportUseCase } from '../../application/use-cases/get-trial-balance-report/get-trial-balance-report.use-case.js'
import { ReportCashController } from './report-cash.controller.js'
import { ReportExportController } from './report-export.controller.js'
import { ReportController } from './report.controller.js'

describe('Report controllers', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('delegates trial-balance query and maps response DTO', async () => {
    const getTrialBalance = {
      execute: vi.fn().mockResolvedValue({
        fromDate: null,
        asOfDate: new Date('2026-12-31T00:00:00.000Z'),
        fundId: null,
        rows: [],
        totalOpeningDebitCents: 0n,
        totalOpeningCreditCents: 0n,
        totalPeriodDebitCents: 0n,
        totalPeriodCreditCents: 0n,
        totalDebitCents: 500_000_00n,
        totalCreditCents: 500_000_00n,
        isBalanced: true,
      }),
    } as unknown as GetTrialBalanceReportUseCase

    const controller = new ReportController(
      {} as GetGeneralLedgerReportUseCase,
      getTrialBalance,
      {} as GetActivityReportUseCase,
      {} as GetBalanceSheetReportUseCase,
      config,
    )

    const dto = await controller.getTrialBalance({ asOfDate: '2026-12-31' })
    expect(dto.asOfDate).toBe('2026-12-31')
    expect(dto.totalDebit).toBe(500_000)
    expect(dto.totalCredit).toBe(500_000)
    expect(dto.isBalanced).toBe(true)
  })

  it('delegates cashbook query on ReportCashController', async () => {
    const getCashbook = {
      execute: vi.fn().mockResolvedValue({
        fromDate: new Date('2026-12-01T00:00:00.000Z'),
        toDate: new Date('2026-12-31T00:00:00.000Z'),
        cashAccountId: null,
        fundId: null,
        openingBalanceCents: 100_000_00n,
        totalDebitCents: 50_000_00n,
        totalCreditCents: 0n,
        endingBalanceCents: 150_000_00n,
        entries: [],
      }),
    } as unknown as GetCashbookReportUseCase

    const controller = new ReportCashController(
      getCashbook,
      {} as GetFundCashbookReportUseCase,
      {} as GetCashFlowReportUseCase,
      config,
    )

    const dto = await controller.getCashbook({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    })
    expect(dto.openingBalance).toBe(100_000)
    expect(dto.endingBalance).toBe(150_000)
  })

  it('streams xlsx file with attachment security headers on export', async () => {
    const exportUseCase = {
      execute: vi.fn().mockResolvedValue({
        buffer: Buffer.from('PK-xlsx-bytes'),
        filename: 'neraca-isak35-2026-12-31.xlsx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    } as unknown as ExportReportUseCase

    const controller = new ReportExportController(exportUseCase, config)
    const set = vi.fn()
    const res = { set } as unknown as Response

    const file = await controller.exportReport(
      'balance-sheet',
      { format: 'xlsx', asOfDate: '2026-12-31' },
      res,
    )

    expect(file).toBeInstanceOf(StreamableFile)
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      }),
    )
  })
})
