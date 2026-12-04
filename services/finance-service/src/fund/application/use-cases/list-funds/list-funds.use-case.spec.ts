import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { ListFundsUseCase } from './list-funds.use-case.js'

const FUND_SPP: Fund = {
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP & Operasional',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('ListFundsUseCase', () => {
  it('enriches each fund with its live cashBalance from ILedgerPort', async () => {
    const repo = {
      findAll: vi.fn().mockResolvedValue([FUND_SPP]),
    } as unknown as IFundRepository
    const ledger = {
      getBalancesSnapshot: vi.fn().mockResolvedValue({
        cashAccountBalances: new Map(),
        fundCashBalances: new Map([['fund-spp', 950_000_00n]]),
      }),
    } as unknown as ILedgerPort

    const useCase = new ListFundsUseCase(repo, ledger)
    const result = await useCase.execute({})

    expect(result).toHaveLength(1)
    expect(result[0].cashBalanceCents).toBe(950_000_00n)
  })
})
