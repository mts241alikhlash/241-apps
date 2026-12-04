import { NotFoundException } from '@nestjs/common'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'
import { SetTransactionCategoryStatusUseCase } from './set-transaction-category-status.use-case.js'

const FUND: Fund = {
  id: 'fund-spp',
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
}

const CAT: TransactionCategory = {
  id: 'cat-1',
  fundId: FUND.id,
  code: 'UANG_SPP',
  name: 'Uang SPP',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: 'coa-4101',
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('SetTransactionCategoryStatusUseCase', () => {
  it('toggles status for existing category in fund and throws 404 when missing', async () => {
    const useCase = new SetTransactionCategoryStatusUseCase(
      {
        findByIdInFund: vi.fn((cid: string) =>
          Promise.resolve(cid === CAT.id ? CAT : null),
        ),
        setStatus: vi.fn().mockResolvedValue({ ...CAT, isActive: false }),
      } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn((fid: string) =>
          Promise.resolve(fid === FUND.id ? FUND : null),
        ),
      } as unknown as IFundRepository,
    )

    await expect(
      useCase.execute({
        fundId: 'missing',
        categoryId: CAT.id,
        isActive: false,
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        fundId: FUND.id,
        categoryId: 'missing',
        isActive: false,
      }),
    ).rejects.toThrow(NotFoundException)

    const updated = await useCase.execute({
      fundId: FUND.id,
      categoryId: CAT.id,
      isActive: false,
    })
    expect(updated.isActive).toBe(false)
  })
})
