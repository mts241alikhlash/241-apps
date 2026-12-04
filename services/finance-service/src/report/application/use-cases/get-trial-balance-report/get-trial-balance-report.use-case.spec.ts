import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetTrialBalanceReportUseCase } from './get-trial-balance-report.use-case.js'

describe('GetTrialBalanceReportUseCase', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('rejects fromDate after asOfDate and unknown fundId', async () => {
    const useCase = new GetTrialBalanceReportUseCase(
      { fetchTrialBalance: vi.fn() } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as IFundRepository,
      config,
    )

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-31T00:00:00Z'),
        asOfDate: new Date('2026-12-01T00:00:00Z'),
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        asOfDate: new Date('2026-12-31T00:00:00Z'),
        fundId: 'missing-fund',
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        asOfDate: new Date('2026-12-31T00:00:00Z'),
        toDate: new Date('2026-12-15T00:00:00Z'),
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('returns balanced trial balance from repository rows', async () => {
    const useCase = new GetTrialBalanceReportUseCase(
      {
        fetchTrialBalance: vi.fn().mockResolvedValue([
          {
            accountId: 'a-1101',
            accountCode: '1101',
            accountName: 'Kas Tunai',
            accountType: 'ASSET',
            normalBalance: 'DEBIT',
            openingDebitCents: 0n,
            openingCreditCents: 0n,
            periodDebitCents: 100_000_00n,
            periodCreditCents: 0n,
          },
          {
            accountId: 'a-3101',
            accountCode: '3101',
            accountName: 'Aset Neto',
            accountType: 'NET_ASSET',
            normalBalance: 'CREDIT',
            openingDebitCents: 0n,
            openingCreditCents: 0n,
            periodDebitCents: 0n,
            periodCreditCents: 100_000_00n,
          },
        ]),
      } as unknown as IReportQueryRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    const result = await useCase.execute({
      asOfDate: new Date('2026-12-31T00:00:00Z'),
    })

    expect(result.isBalanced).toBe(true)
    expect(result.totalDebitCents).toBe(100_000_00n)
  })
})
