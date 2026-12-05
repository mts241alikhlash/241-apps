import { ConfigService } from '@nestjs/config'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetBalanceSheetReportUseCase } from './get-balance-sheet-report.use-case.js'

describe('GetBalanceSheetReportUseCase', () => {
  it('computes ISAK 35 Balance Sheet per restriction column', async () => {
    const useCase = new GetBalanceSheetReportUseCase(
      {
        fetchBalanceSheet: vi.fn().mockResolvedValue([
          {
            accountId: 'a-1101',
            accountCode: '1101',
            accountName: 'Kas Tunai',
            accountType: 'ASSET',
            normalBalance: 'DEBIT',
            restriction: 'RESTRICTED',
            debitCents: 300_000_00n,
            creditCents: 0n,
          },
          {
            accountId: 'a-3201',
            accountCode: '3201',
            accountName: 'Aset Neto Dengan Pembatasan',
            accountType: 'NET_ASSET',
            normalBalance: 'CREDIT',
            restriction: 'RESTRICTED',
            debitCents: 0n,
            creditCents: 300_000_00n,
          },
        ]),
      } as unknown as IReportQueryRepository,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const report = await useCase.execute({
      asOfDate: new Date('2026-12-31T00:00:00Z'),
    })

    expect(report.isBalanced).toBe(true)
    expect(report.totals.assets.restrictedCents).toBe(300_000_00n)
    expect(report.totals.netAssets.restrictedCents).toBe(300_000_00n)
  })
})
