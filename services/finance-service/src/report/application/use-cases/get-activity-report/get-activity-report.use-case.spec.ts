import { ConfigService } from '@nestjs/config'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetActivityReportUseCase } from './get-activity-report.use-case.js'

describe('GetActivityReportUseCase', () => {
  it('computes ISAK 35 Activity Statement from repository aggregates', async () => {
    const useCase = new GetActivityReportUseCase(
      {
        fetchActivity: vi.fn().mockResolvedValue({
          beginningNetAssets: {
            unrestrictedCents: 500_000_00n,
            restrictedCents: 0n,
          },
          aggregates: [
            {
              accountId: 'a-4101',
              accountCode: '4101',
              accountName: 'Pendapatan SPP',
              accountType: 'REVENUE',
              normalBalance: 'CREDIT',
              restriction: 'UNRESTRICTED',
              effectiveSourceType: 'CASH_INFLOW',
              debitCents: 0n,
              creditCents: 200_000_00n,
            },
          ],
        }),
      } as unknown as IReportQueryRepository,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const report = await useCase.execute({
      fromDate: new Date('2026-12-01T00:00:00Z'),
      toDate: new Date('2026-12-31T00:00:00Z'),
    })

    expect(report.surplusDeficit.unrestrictedCents).toBe(200_000_00n)
    expect(report.endingNetAssets.unrestrictedCents).toBe(700_000_00n)
  })
})
