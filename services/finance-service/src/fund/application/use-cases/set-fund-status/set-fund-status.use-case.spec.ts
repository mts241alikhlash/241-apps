import { NotFoundException } from '@nestjs/common'
import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { SetFundStatusUseCase } from './set-fund-status.use-case.js'

function makeFund(overrides: Partial<Fund> = {}): Fund {
  return {
    id: 'fund-1',
    code: 'SPP',
    name: 'SPP',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 1,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('SetFundStatusUseCase', () => {
  it('blocks deactivating system fund with 409 SYSTEM_FUND_IMMUTABLE and toggles custom fund', async () => {
    const sysFund = makeFund({ id: 'sys', code: 'TABUNGAN', isSystem: true })
    const customFund = makeFund({ id: 'custom' })
    const useCase = new SetFundStatusUseCase(
      {
        findById: vi.fn((id: string) =>
          Promise.resolve(
            [sysFund, customFund].find((f) => f.id === id) ?? null,
          ),
        ),
        setStatus: vi
          .fn()
          .mockResolvedValue({ ...customFund, isActive: false }),
      } as unknown as IFundRepository,
      {
        getBalancesSnapshot: vi.fn().mockResolvedValue({
          cashAccountBalances: new Map(),
          fundCashBalances: new Map([['custom', 100_000_00n]]),
        }),
      } as unknown as ILedgerPort,
    )

    await expect(
      useCase.execute({ id: 'missing', isActive: false }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({ id: 'sys', isActive: false }),
    ).rejects.toMatchObject({ code: 'SYSTEM_FUND_IMMUTABLE' })

    const updated = await useCase.execute({ id: 'custom', isActive: false })
    expect(updated.isActive).toBe(false)
    expect(updated.cashBalanceCents).toBe(100_000_00n)
  })
})
