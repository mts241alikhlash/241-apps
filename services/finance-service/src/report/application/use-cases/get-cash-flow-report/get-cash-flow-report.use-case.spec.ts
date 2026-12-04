import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetCashFlowReportUseCase } from './get-cash-flow-report.use-case.js'

describe('GetCashFlowReportUseCase', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('throws NotFoundException when fundId does not exist', async () => {
    const useCase = new GetCashFlowReportUseCase(
      { fetchCashFlow: vi.fn() } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as IFundRepository,
      config,
    )

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-01T00:00:00Z'),
        toDate: new Date('2026-12-31T00:00:00Z'),
        fundId: 'missing',
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('reconciles cash flow opening, net change, and ending cash', async () => {
    const useCase = new GetCashFlowReportUseCase(
      {
        fetchCashFlow: vi.fn().mockResolvedValue({
          openingCashCents: 100_000_00n,
          rows: [
            {
              effectiveSourceType: 'CASH_INFLOW',
              categoryId: 'c-1',
              categoryCode: 'UANG_SPP',
              categoryName: 'Uang SPP',
              netCents: 250_000_00n,
            },
          ],
        }),
      } as unknown as IReportQueryRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    const report = await useCase.execute({
      fromDate: new Date('2026-12-01T00:00:00Z'),
      toDate: new Date('2026-12-31T00:00:00Z'),
    })

    expect(report.isReconciled).toBe(true)
    expect(report.endingCashCents).toBe(350_000_00n)
  })
})
