import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetFundCashbookReportUseCase } from './get-fund-cashbook-report.use-case.js'

describe('GetFundCashbookReportUseCase', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('throws NotFoundException when fundId does not exist', async () => {
    const useCase = new GetFundCashbookReportUseCase(
      { fetchCashbook: vi.fn() } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as IFundRepository,
      config,
    )

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-01T00:00:00Z'),
        toDate: new Date('2026-12-31T00:00:00Z'),
        fundId: 'missing-fund',
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('returns fund header and category breakdown', async () => {
    const useCase = new GetFundCashbookReportUseCase(
      {
        fetchCashbook: vi.fn().mockResolvedValue({
          openingBalanceCents: 300_000_00n,
          lines: [],
        }),
      } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue({
          id: 'f-1',
          code: 'SPP',
          name: 'SPP & Operasional',
          restriction: 'UNRESTRICTED',
          kind: 'OPERATIONAL',
        }),
      } as unknown as IFundRepository,
      config,
    )

    const report = await useCase.execute({
      fromDate: new Date('2026-12-01T00:00:00Z'),
      toDate: new Date('2026-12-31T00:00:00Z'),
      fundId: 'f-1',
    })

    expect(report.fund?.code).toBe('SPP')
    expect(report.endingBalanceCents).toBe(300_000_00n)
  })
})
