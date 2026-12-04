import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetGeneralLedgerReportUseCase } from './get-general-ledger-report.use-case.js'

describe('GetGeneralLedgerReportUseCase', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('synthesizes empty account block when account has no entries', async () => {
    const useCase = new GetGeneralLedgerReportUseCase(
      {
        fetchGeneralLedger: vi.fn().mockResolvedValue([]),
      } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue({
          id: 'a-1101',
          code: '1101',
          name: 'Kas Tunai',
          type: 'ASSET',
          normalBalance: 'DEBIT',
        }),
      } as unknown as IAccountRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    const report = await useCase.execute({
      fromDate: new Date('2026-12-01T00:00:00Z'),
      toDate: new Date('2026-12-31T00:00:00Z'),
      accountId: 'a-1101',
    })

    expect(report.accounts).toHaveLength(1)
    expect(report.accounts[0].accountCode).toBe('1101')
    expect(report.accounts[0].endingBalanceCents).toBe(0n)
  })

  it('throws NotFoundException when accountId does not exist', async () => {
    const useCase = new GetGeneralLedgerReportUseCase(
      { fetchGeneralLedger: vi.fn() } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as IAccountRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-01T00:00:00Z'),
        toDate: new Date('2026-12-31T00:00:00Z'),
        accountId: 'missing',
      }),
    ).rejects.toThrow(NotFoundException)
  })
})
