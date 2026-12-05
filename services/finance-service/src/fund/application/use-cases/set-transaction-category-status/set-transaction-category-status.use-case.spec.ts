import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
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

const ACTIVE_COA: Account = {
  id: 'coa-4101',
  code: '4101',
  name: 'Pendapatan SPP',
  type: 'REVENUE',
  normalBalance: 'CREDIT',
  restriction: 'UNRESTRICTED',
  parentId: null,
  isPosting: true,
  isSystem: true,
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
      {
        findById: vi.fn().mockResolvedValue(ACTIVE_COA),
      } as unknown as IAccountRepository,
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

  it('rejects activating a category whose COA account is inactive (400)', async () => {
    const inactiveCat: TransactionCategory = { ...CAT, isActive: false }
    const useCase = new SetTransactionCategoryStatusUseCase(
      {
        findByIdInFund: vi.fn().mockResolvedValue(inactiveCat),
        setStatus: vi.fn(),
      } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn().mockResolvedValue(FUND),
      } as unknown as IFundRepository,
      {
        findById: vi.fn().mockResolvedValue({ ...ACTIVE_COA, isActive: false }),
      } as unknown as IAccountRepository,
    )

    await expect(
      useCase.execute({
        fundId: FUND.id,
        categoryId: inactiveCat.id,
        isActive: true,
      }),
    ).rejects.toThrow(BadRequestException)
  })
})
