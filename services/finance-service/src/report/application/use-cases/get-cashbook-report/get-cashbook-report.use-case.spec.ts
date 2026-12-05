import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'
import { GetCashbookReportUseCase } from './get-cashbook-report.use-case.js'

describe('GetCashbookReportUseCase', () => {
  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  it('rejects inverted date range and missing cash account', async () => {
    const useCase = new GetCashbookReportUseCase(
      { fetchCashbook: vi.fn() } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as ICashAccountRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-31T00:00:00Z'),
        toDate: new Date('2026-12-01T00:00:00Z'),
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        fromDate: new Date('2026-12-01T00:00:00Z'),
        toDate: new Date('2026-12-31T00:00:00Z'),
        cashAccountId: 'missing-id',
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('resolves cashAccount coaAccountId and builds running balance report', async () => {
    const fetchCashbook = vi.fn().mockResolvedValue({
      openingBalanceCents: 200_000_00n,
      lines: [],
    })
    const useCase = new GetCashbookReportUseCase(
      { fetchCashbook } as unknown as IReportQueryRepository,
      {
        findById: vi.fn().mockResolvedValue({
          id: 'ca-1',
          coaAccountId: 'coa-1101',
        }),
      } as unknown as ICashAccountRepository,
      { findById: vi.fn() } as unknown as IFundRepository,
      config,
    )

    const result = await useCase.execute({
      fromDate: new Date('2026-12-01T00:00:00Z'),
      toDate: new Date('2026-12-31T00:00:00Z'),
      cashAccountId: 'ca-1',
    })

    expect(fetchCashbook).toHaveBeenCalledWith(
      expect.objectContaining({ cashCoaAccountId: 'coa-1101' }),
    )
    expect(result.endingBalanceCents).toBe(200_000_00n)
  })
})
