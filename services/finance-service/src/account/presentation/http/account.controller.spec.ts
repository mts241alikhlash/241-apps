import type { CreateAccountUseCase } from '../../application/use-cases/create-account/create-account.use-case.js'
import type { DeleteAccountUseCase } from '../../application/use-cases/delete-account/delete-account.use-case.js'
import type { ListAccountsUseCase } from '../../application/use-cases/list-accounts/list-accounts.use-case.js'
import type { SetAccountStatusUseCase } from '../../application/use-cases/set-account-status/set-account-status.use-case.js'
import type { UpdateAccountUseCase } from '../../application/use-cases/update-account/update-account.use-case.js'
import type { Account } from '../../domain/entities/account.entity.js'
import { AccountController } from './account.controller.js'

const SAMPLE_ACCOUNT: Account = {
  id: 'acc-1',
  code: '1101',
  name: 'Kas Tunai Bendahara',
  type: 'ASSET',
  normalBalance: 'DEBIT',
  restriction: null,
  parentId: 'acc-1100',
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('AccountController', () => {
  it('maps accounts to response DTOs without deletedAt', async () => {
    const controller = new AccountController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_ACCOUNT]),
      } as unknown as ListAccountsUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_ACCOUNT),
      } as unknown as CreateAccountUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_ACCOUNT),
      } as unknown as UpdateAccountUseCase,
      {
        execute: vi
          .fn()
          .mockResolvedValue({ ...SAMPLE_ACCOUNT, isActive: false }),
      } as unknown as SetAccountStatusUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteAccountUseCase,
    )

    const listed = await controller.list({})
    expect(listed).toHaveLength(1)
    expect(listed[0]).not.toHaveProperty('deletedAt')
    expect(listed[0].createdAt).toBe('2026-12-01T00:00:00.000Z')

    const status = await controller.setStatus('acc-1', { isActive: false })
    expect(status.isActive).toBe(false)
  })
})
