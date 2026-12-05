import { NotFoundException } from '@nestjs/common'
import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccount } from '../../../domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'
import { SetCashAccountStatusUseCase } from './set-cash-account-status.use-case.js'

const CASH_ACCOUNT: CashAccount = {
  id: 'ca-1',
  code: 'BANK_BSI',
  name: 'Bank BSI',
  type: 'BANK',
  bankName: 'BSI',
  accountNumber: '123',
  accountHolder: 'Madrasah',
  coaAccountId: 'coa-1102',
  isDefault: false,
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('SetCashAccountStatusUseCase', () => {
  it('toggles status and returns enriched live balance, or throws 404 when missing', async () => {
    const useCase = new SetCashAccountStatusUseCase(
      {
        findById: vi.fn((id: string) =>
          Promise.resolve(id === 'ca-1' ? CASH_ACCOUNT : null),
        ),
        setStatus: vi
          .fn()
          .mockResolvedValue({ ...CASH_ACCOUNT, isActive: false }),
      } as unknown as ICashAccountRepository,
      {
        getBalancesSnapshot: vi.fn().mockResolvedValue({
          cashAccountBalances: new Map([['ca-1', 350_000_00n]]),
          fundCashBalances: new Map(),
        }),
      } as unknown as ILedgerPort,
    )

    await expect(
      useCase.execute({ id: 'missing', isActive: false }),
    ).rejects.toThrow(NotFoundException)

    const updated = await useCase.execute({ id: 'ca-1', isActive: false })
    expect(updated.isActive).toBe(false)
    expect(updated.balanceCents).toBe(350_000_00n)
  })
})
