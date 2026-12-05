import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type {
  Account,
  AccountUsage,
} from '../../../domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../domain/repositories/account.repository.js'
import { UpdateAccountUseCase } from './update-account.use-case.js'

function makeAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    code: '1101',
    name: 'Kas Tunai Bendahara',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: 'header-1',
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
  seed: Account[],
  usage?: Partial<AccountUsage>,
): IAccountRepository {
  const rows = [...seed]
  return {
    findAll: vi.fn().mockResolvedValue(rows),
    findById: vi.fn((id) =>
      Promise.resolve(rows.find((row) => row.id === id) ?? null),
    ),
    findByIds: vi.fn(),
    findByCode: vi.fn((code) =>
      Promise.resolve(rows.find((row) => row.code === code) ?? null),
    ),
    create: vi.fn(),
    update: vi.fn((id, data) => {
      const target = rows.find((row) => row.id === id)!
      const definedEntries = Object.entries(data).filter(
        ([, value]) => value !== undefined,
      )
      return Promise.resolve({
        ...target,
        ...Object.fromEntries(definedEntries),
      })
    }),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn((accountId: string, candidateParentId: string) => {
      let cursor: string | null = candidateParentId
      while (cursor) {
        if (cursor === accountId) return Promise.resolve(true)
        cursor = rows.find((row) => row.id === cursor)?.parentId ?? null
      }
      return Promise.resolve(false)
    }),
    getUsage: vi.fn().mockResolvedValue({
      hasChildren: false,
      hasCashAccount: false,
      hasCategories: false,
      hasJournalLines: false,
      ...usage,
    }),
  }
}

describe('UpdateAccountUseCase', () => {
  it('throws 409 SYSTEM_ACCOUNT_IMMUTABLE when mutating code, type, isPosting, or deactivating a system account', async () => {
    const sysAccount = makeAccount({ id: 'sys-1', isSystem: true })
    const repo = makeFakeRepo([sysAccount])
    const useCase = new UpdateAccountUseCase(repo)

    await expect(
      useCase.execute('sys-1', { code: '9999' }),
    ).rejects.toMatchObject({ code: 'SYSTEM_ACCOUNT_IMMUTABLE' })

    await expect(
      useCase.execute('sys-1', { type: 'REVENUE' }),
    ).rejects.toBeInstanceOf(ApiConflictException)

    await expect(
      useCase.execute('sys-1', { isPosting: false }),
    ).rejects.toMatchObject({ code: 'SYSTEM_ACCOUNT_IMMUTABLE' })

    await expect(
      useCase.execute('sys-1', { isActive: false }),
    ).rejects.toMatchObject({ code: 'SYSTEM_ACCOUNT_IMMUTABLE' })

    const renamed = await useCase.execute('sys-1', { name: 'Kas Tunai Utama' })
    expect(renamed.name).toBe('Kas Tunai Utama')
  })

  it('rejects self-parenting and cyclic parent hierarchy with 400', async () => {
    const parent = makeAccount({
      id: 'h-1',
      code: '1000',
      isPosting: false,
      parentId: null,
    })
    const child = makeAccount({
      id: 'h-2',
      code: '1100',
      isPosting: false,
      parentId: 'h-1',
    })
    const repo = makeFakeRepo([parent, child])
    const useCase = new UpdateAccountUseCase(repo)

    await expect(useCase.execute('h-1', { parentId: 'h-1' })).rejects.toThrow(
      BadRequestException,
    )

    await expect(useCase.execute('h-1', { parentId: 'h-2' })).rejects.toThrow(
      BadRequestException,
    )
  })

  it('throws 404 when account does not exist', async () => {
    const repo = makeFakeRepo([])
    const useCase = new UpdateAccountUseCase(repo)

    await expect(
      useCase.execute('missing', { name: 'Updated' }),
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects missing parent (404), posting parent (400), and parent-type mismatches on parentId or type change (400)', async () => {
    const assetHeader = makeAccount({
      id: 'hdr-asset',
      code: '1100',
      type: 'ASSET',
      isPosting: false,
      parentId: null,
    })
    const postingPeer = makeAccount({
      id: 'post-peer',
      code: '1102',
      type: 'ASSET',
      isPosting: true,
      parentId: 'hdr-asset',
    })
    const expenseChild = makeAccount({
      id: 'exp-child',
      code: '5199',
      type: 'EXPENSE',
      isPosting: true,
      parentId: null,
    })
    const assetChild = makeAccount({
      id: 'asset-child',
      code: '1105',
      type: 'ASSET',
      isPosting: true,
      parentId: 'hdr-asset',
    })
    const repo = makeFakeRepo([
      assetHeader,
      postingPeer,
      expenseChild,
      assetChild,
    ])
    const useCase = new UpdateAccountUseCase(repo)

    await expect(
      useCase.execute(expenseChild.id, { parentId: 'missing-parent' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute(assetChild.id, { parentId: postingPeer.id }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute(expenseChild.id, { parentId: assetHeader.id }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute(assetChild.id, { type: 'EXPENSE' }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects type or isPosting mutations when account is in use (409)', async () => {
    const postingInUse = makeAccount({
      id: 'in-use-post',
      isPosting: true,
      parentId: null,
    })
    const useCasePosting = new UpdateAccountUseCase(
      makeFakeRepo([postingInUse], { hasJournalLines: true }),
    )

    await expect(
      useCasePosting.execute(postingInUse.id, { type: 'EXPENSE' }),
    ).rejects.toThrow(ConflictException)

    await expect(
      useCasePosting.execute(postingInUse.id, { isPosting: false }),
    ).rejects.toThrow(ConflictException)

    const headerWithKids = makeAccount({
      id: 'in-use-hdr',
      isPosting: false,
      parentId: null,
    })
    const useCaseHeader = new UpdateAccountUseCase(
      makeFakeRepo([headerWithKids], { hasChildren: true }),
    )

    await expect(
      useCaseHeader.execute(headerWithKids.id, { isPosting: true }),
    ).rejects.toThrow(ConflictException)
  })
})
