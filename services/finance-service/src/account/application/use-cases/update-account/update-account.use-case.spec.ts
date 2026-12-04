import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Account } from '../../../domain/entities/account.entity.js'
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

function makeFakeRepo(seed: Account[]): IAccountRepository {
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
      return Promise.resolve({ ...target, ...data })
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
})
