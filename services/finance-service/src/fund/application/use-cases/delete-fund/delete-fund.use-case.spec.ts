import { ConflictException, NotFoundException } from '@nestjs/common'
import type { Fund, FundUsage } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { DeleteFundUseCase } from './delete-fund.use-case.js'

function makeFund(overrides: Partial<Fund> = {}): Fund {
  return {
    id: 'fund-1',
    code: 'EKSTRA',
    name: 'Ekstrakurikuler',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 8,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

function makeFakeRepo(
  fund: Fund | null,
  usage?: Partial<FundUsage>,
): IFundRepository {
  return {
    findById: vi.fn().mockResolvedValue(fund),
    getUsage: vi.fn().mockResolvedValue({
      hasCategories: false,
      hasJournalLines: false,
      hasCashTransactions: false,
      hasCashTransfers: false,
      hasFundTransfers: false,
      ...usage,
    }),
    softDelete: vi.fn().mockResolvedValue(undefined),
  } as unknown as IFundRepository
}

describe('DeleteFundUseCase', () => {
  it('throws 409 SYSTEM_FUND_IMMUTABLE when deleting a system fund', async () => {
    const repo = makeFakeRepo(
      makeFund({ code: 'TABUNGAN', kind: 'SAVINGS', isSystem: true }),
    )
    const useCase = new DeleteFundUseCase(repo)

    await expect(useCase.execute('fund-1')).rejects.toMatchObject({
      code: 'SYSTEM_FUND_IMMUTABLE',
    })
  })

  it('rejects deleting a fund that still has categories or ledger entries', async () => {
    const repo = makeFakeRepo(makeFund(), { hasJournalLines: true })
    const useCase = new DeleteFundUseCase(repo)

    await expect(useCase.execute('fund-1')).rejects.toThrow(ConflictException)
  })

  it('soft-deletes unused non-system fund and throws 404 when missing', async () => {
    const repo = makeFakeRepo(makeFund())
    const useCase = new DeleteFundUseCase(repo)

    await expect(useCase.execute('fund-1')).resolves.toBeUndefined()

    const missing = new DeleteFundUseCase(makeFakeRepo(null))
    await expect(missing.execute('missing')).rejects.toThrow(NotFoundException)
  })
})
