import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { UpdateFundUseCase } from './update-fund.use-case.js'

function makeFund(overrides: Partial<Fund> = {}): Fund {
  return {
    id: 'fund-tab',
    code: 'TABUNGAN',
    name: 'Tabungan Santri',
    restriction: 'RESTRICTED',
    kind: 'SAVINGS',
    description: null,
    isSystem: true,
    isActive: true,
    sortOrder: 4,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('UpdateFundUseCase', () => {
  it('throws 409 SYSTEM_FUND_IMMUTABLE when mutating code, kind, restriction, or deactivating a system fund', async () => {
    const systemFund = makeFund()
    const repo = {
      findById: vi.fn().mockResolvedValue(systemFund),
      update: vi.fn((_id, data) => Promise.resolve({ ...systemFund, ...data })),
      getUsage: vi.fn(),
    } as unknown as IFundRepository
    const ledger = {
      getBalancesSnapshot: vi.fn().mockResolvedValue({
        cashAccountBalances: new Map(),
        fundCashBalances: new Map([['fund-tab', 200_000_00n]]),
      }),
    } as unknown as ILedgerPort

    const useCase = new UpdateFundUseCase(repo, ledger)

    await expect(
      useCase.execute('fund-tab', { code: 'OTHER' }),
    ).rejects.toMatchObject({ code: 'SYSTEM_FUND_IMMUTABLE' })

    await expect(
      useCase.execute('fund-tab', { kind: 'OPERATIONAL' }),
    ).rejects.toMatchObject({ code: 'SYSTEM_FUND_IMMUTABLE' })

    await expect(
      useCase.execute('fund-tab', { restriction: 'UNRESTRICTED' }),
    ).rejects.toMatchObject({ code: 'SYSTEM_FUND_IMMUTABLE' })

    await expect(
      useCase.execute('fund-tab', { isActive: false }),
    ).rejects.toMatchObject({ code: 'SYSTEM_FUND_IMMUTABLE' })

    const updated = await useCase.execute('fund-tab', {
      description: 'Dana titipan santri',
    })
    expect(updated.description).toBe('Dana titipan santri')
    expect(updated.cashBalanceCents).toBe(200_000_00n)
  })

  it('rejects changing an operational fund to SAVINGS or missing fund', async () => {
    const opFund = makeFund({
      id: 'fund-op',
      code: 'SPP',
      kind: 'OPERATIONAL',
      isSystem: false,
    })
    const repo = {
      findById: vi.fn((id: string) =>
        Promise.resolve(id === 'fund-op' ? opFund : null),
      ),
    } as unknown as IFundRepository
    const ledger = { getBalancesSnapshot: vi.fn() } as unknown as ILedgerPort
    const useCase = new UpdateFundUseCase(repo, ledger)

    await expect(
      useCase.execute('fund-op', { kind: 'SAVINGS' }),
    ).rejects.toThrow(BadRequestException)

    await expect(useCase.execute('missing', { name: 'X' })).rejects.toThrow(
      NotFoundException,
    )
  })
})
