import { ConflictException, NotFoundException } from '@nestjs/common'
import type {
  Account,
  AccountUsage,
} from '../../../domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../domain/repositories/account.repository.js'
import { DeleteAccountUseCase } from './delete-account.use-case.js'

function makeAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    code: '5199',
    name: 'Beban Custom',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: false,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

function makeFakeRepo(
  account: Account | null,
  usage?: Partial<AccountUsage>,
): IAccountRepository {
  return {
    findById: vi.fn().mockResolvedValue(account),
    getUsage: vi.fn().mockResolvedValue({
      hasChildren: false,
      hasCashAccount: false,
      hasCategories: false,
      hasJournalLines: false,
      ...usage,
    }),
    softDelete: vi.fn().mockResolvedValue(undefined),
  } as unknown as IAccountRepository
}

describe('DeleteAccountUseCase', () => {
  it('throws 409 SYSTEM_ACCOUNT_IMMUTABLE when deleting a system account', async () => {
    const repo = makeFakeRepo(makeAccount({ isSystem: true }))
    const useCase = new DeleteAccountUseCase(repo)

    await expect(useCase.execute('acc-1')).rejects.toMatchObject({
      code: 'SYSTEM_ACCOUNT_IMMUTABLE',
    })
  })

  it('throws 409 when account is referenced by journal lines, categories, cash account, or children', async () => {
    const repo = makeFakeRepo(makeAccount(), { hasJournalLines: true })
    const useCase = new DeleteAccountUseCase(repo)

    await expect(useCase.execute('acc-1')).rejects.toThrow(ConflictException)
  })

  it('soft-deletes unused non-system account and throws 404 when absent', async () => {
    const repo = makeFakeRepo(makeAccount())
    const useCase = new DeleteAccountUseCase(repo)

    await expect(useCase.execute('acc-1')).resolves.toBeUndefined()

    const missingUseCase = new DeleteAccountUseCase(makeFakeRepo(null))
    await expect(missingUseCase.execute('missing')).rejects.toThrow(
      NotFoundException,
    )
  })
})
