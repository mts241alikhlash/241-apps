import type { Account } from '../../../domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../domain/repositories/account.repository.js'
import { SetAccountStatusUseCase } from './set-account-status.use-case.js'

function makeAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    code: '1101',
    name: 'Kas Tunai',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('SetAccountStatusUseCase', () => {
  it('blocks deactivating a system account with 409 SYSTEM_ACCOUNT_IMMUTABLE', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(makeAccount({ isSystem: true })),
      setStatus: vi.fn(),
    } as unknown as IAccountRepository
    const useCase = new SetAccountStatusUseCase(repo)

    await expect(
      useCase.execute({ id: 'acc-1', isActive: false }),
    ).rejects.toMatchObject({ code: 'SYSTEM_ACCOUNT_IMMUTABLE' })
  })

  it('toggles status on non-system accounts', async () => {
    const custom = makeAccount({ isSystem: false, isActive: true })
    const repo = {
      findById: vi.fn().mockResolvedValue(custom),
      setStatus: vi.fn().mockResolvedValue({ ...custom, isActive: false }),
    } as unknown as IAccountRepository
    const useCase = new SetAccountStatusUseCase(repo)

    const updated = await useCase.execute({ id: 'acc-1', isActive: false })
    expect(updated.isActive).toBe(false)
  })
})
