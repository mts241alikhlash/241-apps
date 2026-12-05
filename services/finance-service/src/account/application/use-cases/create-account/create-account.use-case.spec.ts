import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../domain/repositories/account.repository.js'
import { CreateAccountUseCase } from './create-account.use-case.js'

function makeAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    code: '1100',
    name: 'Kas dan Setara Kas',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: false,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

function makeFakeRepo(seed: Account[] = []): IAccountRepository {
  const rows = [...seed]
  return {
    findAll: vi.fn().mockResolvedValue(rows),
    findById: vi.fn((id) =>
      Promise.resolve(rows.find((row) => row.id === id) ?? null),
    ),
    findByIds: vi.fn((ids) =>
      Promise.resolve(rows.filter((row) => ids.includes(row.id))),
    ),
    findByCode: vi.fn((code) =>
      Promise.resolve(rows.find((row) => row.code === code) ?? null),
    ),
    create: vi.fn((input) =>
      Promise.resolve(
        makeAccount({
          id: 'new-acc',
          code: input.code,
          name: input.name,
          type: input.type,
          normalBalance: input.normalBalance,
          restriction: input.restriction,
          parentId: input.parentId,
          isPosting: input.isPosting,
          isSystem: false,
          isActive: input.isActive,
        }),
      ),
    ),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn().mockResolvedValue(false),
    getUsage: vi.fn().mockResolvedValue({
      hasChildren: false,
      hasCashAccount: false,
      hasCategories: false,
      hasJournalLines: false,
    }),
  }
}

describe('CreateAccountUseCase', () => {
  it('creates non-system account with derived normalBalance and header parent', async () => {
    const header = makeAccount()
    const repo = makeFakeRepo([header])
    const useCase = new CreateAccountUseCase(repo)

    const created = await useCase.execute({
      code: ' 1105 ',
      name: ' Kas Kecil ',
      type: 'ASSET',
      parentId: header.id,
    })

    expect(created.code).toBe('1105')
    expect(created.name).toBe('Kas Kecil')
    expect(created.normalBalance).toBe('DEBIT')
    expect(created.isSystem).toBe(false)
    expect(created.parentId).toBe(header.id)
  })

  it('rejects duplicate code with 409 ConflictException', async () => {
    const repo = makeFakeRepo([makeAccount({ code: '4101' })])
    const useCase = new CreateAccountUseCase(repo)

    await expect(
      useCase.execute({ code: '4101', name: 'Duplicate', type: 'REVENUE' }),
    ).rejects.toThrow(ConflictException)
  })

  it('rejects missing parent with 404 and posting parent with 400', async () => {
    const postingAccount = makeAccount({
      id: 'post-1',
      code: '1101',
      isPosting: true,
    })
    const repo = makeFakeRepo([postingAccount])
    const useCase = new CreateAccountUseCase(repo)

    await expect(
      useCase.execute({
        code: '1105',
        name: 'Child',
        type: 'ASSET',
        parentId: 'missing-id',
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        code: '1105',
        name: 'Child',
        type: 'ASSET',
        parentId: postingAccount.id,
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects parent account with mismatched AccountType (400)', async () => {
    const assetHeader = makeAccount({
      id: 'hdr-asset',
      code: '1100',
      type: 'ASSET',
      isPosting: false,
    })
    const repo = makeFakeRepo([assetHeader])
    const useCase = new CreateAccountUseCase(repo)

    await expect(
      useCase.execute({
        code: '5199',
        name: 'Wrong Parent Type',
        type: 'EXPENSE',
        parentId: assetHeader.id,
      }),
    ).rejects.toThrow(BadRequestException)
  })
})
