import type { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import { GetMeSavingsUseCase } from './get-me-savings.use-case.js'

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('GetMeSavingsUseCase', () => {
  it('returns 0 balance and empty transactions when student has no savings account yet (never 404)', async () => {
    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue(null),
      findPaginatedTransactions: vi.fn(),
    } as unknown as ISavingsRepository

    const useCase = new GetMeSavingsUseCase(savings)
    const result = await useCase.execute({ userId: USER_ID })

    expect(result.data).toEqual([])
    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      accountId: null,
      userId: USER_ID,
      currentBalanceCents: 0n,
      isActive: true,
    })
  })

  it('returns paginated transactions scoped to the authenticated student savings account', async () => {
    const findPaginatedTransactions = vi.fn().mockResolvedValue({
      data: [
        {
          id: 'tx-1',
          slipNumber: 'TAB-202612-0001',
          savingsAccountId: 'sav-1',
          transactionDate: NOW,
          type: 'DEPOSIT',
          cashAccountId: 'ca-1',
          amountCents: 100_000_00n,
          balanceAfterCents: 100_000_00n,
          note: null,
          status: 'POSTED',
          voidReason: null,
          processedBy: 'staff-1',
          journalEntryId: 'j-1',
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })

    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue({
        id: 'sav-1',
        userId: USER_ID,
        currentBalanceCents: 100_000_00n,
        isActive: true,
        createdAt: NOW,
        updatedAt: NOW,
      }),
      findPaginatedTransactions,
    } as unknown as ISavingsRepository

    const useCase = new GetMeSavingsUseCase(savings)
    const result = await useCase.execute({
      userId: USER_ID,
      page: 1,
      limit: 10,
    })

    expect(result.data).toHaveLength(1)
    expect(result.meta.currentBalanceCents).toBe(100_000_00n)
    expect(findPaginatedTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ savingsAccountId: 'sav-1' }),
    )
  })
})
