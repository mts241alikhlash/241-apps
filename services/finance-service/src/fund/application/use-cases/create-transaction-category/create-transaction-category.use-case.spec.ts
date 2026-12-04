import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'
import { CreateTransactionCategoryUseCase } from './create-transaction-category.use-case.js'

const FUND: Fund = {
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP & Operasional',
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

function makeCoa(overrides: Partial<Account> = {}): Account {
  return {
    id: 'coa-1',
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
    ...overrides,
  }
}

describe('CreateTransactionCategoryUseCase', () => {
  it('throws 400 CATEGORY_COA_MISMATCH when OUTFLOW maps to REVENUE or INFLOW maps to EXPENSE', async () => {
    const revCoa = makeCoa({ id: 'coa-rev', code: '4101', type: 'REVENUE' })
    const expCoa = makeCoa({ id: 'coa-exp', code: '5101', type: 'EXPENSE' })

    const useCase = new CreateTransactionCategoryUseCase(
      {
        findByCodeInFund: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
      } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn().mockResolvedValue(FUND),
      } as unknown as IFundRepository,
      {
        findById: vi.fn((id: string) =>
          Promise.resolve([revCoa, expCoa].find((a) => a.id === id) ?? null),
        ),
      } as unknown as IAccountRepository,
    )

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'BAD_OUTFLOW',
        name: 'Wrong Direction',
        direction: 'OUTFLOW',
        coaAccountId: revCoa.id,
      }),
    ).rejects.toMatchObject({ code: 'CATEGORY_COA_MISMATCH' })

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'BAD_INFLOW',
        name: 'Wrong Direction',
        direction: 'INFLOW',
        coaAccountId: expCoa.id,
      }),
    ).rejects.toBeInstanceOf(ApiBadRequestException)
  })

  it('validates fund existence (404), COA existence (404), posting/active (400), and code uniqueness (409)', async () => {
    const headerCoa = makeCoa({ id: 'coa-hdr', isPosting: false })
    const inactiveCoa = makeCoa({ id: 'coa-off', isActive: false })
    const validCoa = makeCoa({ id: 'coa-ok', type: 'EXPENSE' })
    const existingCat: TransactionCategory = {
      id: 'cat-1',
      fundId: FUND.id,
      code: 'DUP',
      name: 'Existing',
      direction: 'OUTFLOW',
      scope: 'GENERAL',
      coaAccountId: validCoa.id,
      isActive: true,
      deletedAt: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    }

    const useCase = new CreateTransactionCategoryUseCase(
      {
        findByCodeInFund: vi.fn((_f: string, code: string) =>
          Promise.resolve(code === 'DUP' ? existingCat : null),
        ),
        create: vi.fn((input) => Promise.resolve({ ...existingCat, ...input })),
      } as unknown as ITransactionCategoryRepository,
      {
        findById: vi.fn((id: string) =>
          Promise.resolve(id === FUND.id ? FUND : null),
        ),
      } as unknown as IFundRepository,
      {
        findById: vi.fn((id: string) =>
          Promise.resolve(
            [headerCoa, inactiveCoa, validCoa].find((a) => a.id === id) ?? null,
          ),
        ),
      } as unknown as IAccountRepository,
    )

    await expect(
      useCase.execute({
        fundId: 'missing-fund',
        code: 'C1',
        name: 'C1',
        direction: 'OUTFLOW',
        coaAccountId: validCoa.id,
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'C2',
        name: 'C2',
        direction: 'INFLOW',
        coaAccountId: 'missing-coa',
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'C3',
        name: 'C3',
        direction: 'INFLOW',
        coaAccountId: headerCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'C4',
        name: 'C4',
        direction: 'INFLOW',
        coaAccountId: inactiveCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        fundId: FUND.id,
        code: 'DUP',
        name: 'Dup',
        direction: 'OUTFLOW',
        coaAccountId: validCoa.id,
      }),
    ).rejects.toThrow(ConflictException)

    const ok = await useCase.execute({
      fundId: FUND.id,
      code: 'OPERASIONAL',
      name: 'Operasional',
      direction: 'OUTFLOW',
      coaAccountId: validCoa.id,
    })
    expect(ok.code).toBe('OPERASIONAL')
  })
})
