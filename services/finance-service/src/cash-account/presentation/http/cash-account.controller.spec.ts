import type { CreateCashAccountUseCase } from '../../application/use-cases/create-cash-account/create-cash-account.use-case.js'
import type { ListCashAccountsUseCase } from '../../application/use-cases/list-cash-accounts/list-cash-accounts.use-case.js'
import type { SetCashAccountStatusUseCase } from '../../application/use-cases/set-cash-account-status/set-cash-account-status.use-case.js'
import type { UpdateCashAccountUseCase } from '../../application/use-cases/update-cash-account/update-cash-account.use-case.js'
import type { CashAccountWithBalance } from '../../domain/entities/cash-account.entity.js'
import { CashAccountController } from './cash-account.controller.js'

const SAMPLE_CASH: CashAccountWithBalance = {
  id: 'ca-1',
  code: 'KAS_TUNAI',
  name: 'Kas Tunai Bendahara',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: 'coa-1101',
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  balanceCents: 1_500_000_00n,
}

describe('CashAccountController', () => {
  it('formats live balance as number and omits deletedAt', async () => {
    const controller = new CashAccountController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_CASH]),
      } as unknown as ListCashAccountsUseCase,
      {
        execute: vi
          .fn()
          .mockResolvedValue({ ...SAMPLE_CASH, balanceCents: 0n }),
      } as unknown as CreateCashAccountUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_CASH),
      } as unknown as UpdateCashAccountUseCase,
      {
        execute: vi.fn().mockResolvedValue({ ...SAMPLE_CASH, isActive: false }),
      } as unknown as SetCashAccountStatusUseCase,
    )

    const listed = await controller.list({})
    expect(listed[0].balance).toBe(1500000)
    expect(listed[0]).not.toHaveProperty('deletedAt')

    const status = await controller.setStatus('ca-1', { isActive: false })
    expect(status.isActive).toBe(false)
  })
})
