import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashAccount } from '../../../domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'
import { CreateCashAccountUseCase } from './create-cash-account.use-case.js'

function makeCoa(overrides: Partial<Account> = {}): Account {
  return {
    id: 'coa-1102',
    code: '1102',
    name: 'Bank BSI Operasional',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: 'coa-1100',
    isPosting: true,
    isSystem: false,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

function makeCashAccount(overrides: Partial<CashAccount> = {}): CashAccount {
  return {
    id: 'ca-1',
    code: 'BANK_BSI',
    name: 'Bank BSI Operasional',
    type: 'BANK',
    bankName: 'BSI',
    accountNumber: '7123456789',
    accountHolder: 'MTs Persis 241',
    coaAccountId: 'coa-1102',
    isDefault: false,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

function buildDeps(options?: {
  coaList?: Account[]
  cashAccounts?: CashAccount[]
  cashBalanceCents?: bigint
}) {
  const coaRows = [...(options?.coaList ?? [])]
  const cashRows = [...(options?.cashAccounts ?? [])]
  let nextSeq = 2

  const ledger = {
    withTransaction: vi.fn((fn: (tx: LedgerTx) => Promise<unknown>) =>
      fn({ $executeRaw: vi.fn() }),
    ),
    getBalancesSnapshot: vi.fn((ids: readonly string[]) =>
      Promise.resolve({
        cashAccountBalances: new Map(
          ids.map((id) => [id, options?.cashBalanceCents ?? 0n]),
        ),
        fundCashBalances: new Map(),
      }),
    ),
  } as unknown as ILedgerPort

  const accounts = {
    findById: vi.fn((id: string) =>
      Promise.resolve(coaRows.find((c) => c.id === id) ?? null),
    ),
    allocateCashPostingAccount: vi.fn((name: string) => {
      const code = `11${String(nextSeq++).padStart(2, '0')}`
      const allocated = makeCoa({ id: `coa-${code}`, code, name })
      coaRows.push(allocated)
      return Promise.resolve(allocated)
    }),
  } as unknown as IAccountRepository

  const cashAccounts = {
    findByCode: vi.fn((code: string) =>
      Promise.resolve(cashRows.find((c) => c.code === code) ?? null),
    ),
    findByCoaAccountId: vi.fn((coaId: string) =>
      Promise.resolve(cashRows.find((c) => c.coaAccountId === coaId) ?? null),
    ),
    create: vi.fn((input) => {
      const created = makeCashAccount({
        id: 'ca-created',
        code: input.code,
        name: input.name,
        type: input.type,
        bankName: input.bankName,
        accountNumber: input.accountNumber,
        accountHolder: input.accountHolder,
        coaAccountId: input.coaAccountId,
        isDefault: input.isDefault,
        isActive: input.isActive,
      })
      cashRows.push(created)
      return Promise.resolve(created)
    }),
  } as unknown as ICashAccountRepository

  return {
    useCase: new CreateCashAccountUseCase(cashAccounts, accounts, ledger),
    accounts,
    cashAccounts,
    ledger,
  }
}

describe('CreateCashAccountUseCase', () => {
  it('auto-allocates next unused 11xx posting COA under 1100 when coaAccountId is omitted', async () => {
    const { useCase, accounts } = buildDeps()

    const created = await useCase.execute({
      code: 'BANK_BSI',
      name: 'Bank BSI Operasional',
      type: 'BANK',
      bankName: 'BSI',
      accountNumber: '7123456789',
      accountHolder: 'MTs Persis 241',
    })

    expect(created.coaAccountId).toBe('coa-1102')
    expect(created.balanceCents).toBe(0n)
    expect(accounts.allocateCashPostingAccount).toHaveBeenCalledWith(
      'Bank BSI Operasional',
      expect.anything(),
    )
  })

  it('rejects missing, non-ASSET, header, inactive, or already-bound coaAccountId', async () => {
    const revenueCoa = makeCoa({ id: 'coa-rev', code: '4101', type: 'REVENUE' })
    const headerCoa = makeCoa({ id: 'coa-hdr', code: '1100', isPosting: false })
    const inactiveCoa = makeCoa({
      id: 'coa-off',
      code: '1103',
      isActive: false,
    })
    const boundCoa = makeCoa({ id: 'coa-used', code: '1101' })
    const existingCash = makeCashAccount({
      id: 'ca-existing',
      code: 'KAS_TUNAI',
      coaAccountId: 'coa-used',
    })

    const { useCase } = buildDeps({
      coaList: [revenueCoa, headerCoa, inactiveCoa, boundCoa],
      cashAccounts: [existingCash],
    })

    await expect(
      useCase.execute({
        code: 'B1',
        name: 'Missing',
        type: 'BANK',
        coaAccountId: 'missing-coa',
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        code: 'B2',
        name: 'Revenue',
        type: 'BANK',
        coaAccountId: revenueCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        code: 'B3',
        name: 'Header',
        type: 'BANK',
        coaAccountId: headerCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        code: 'B4',
        name: 'Inactive',
        type: 'BANK',
        coaAccountId: inactiveCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        code: 'B5',
        name: 'Already Used',
        type: 'BANK',
        coaAccountId: boundCoa.id,
      }),
    ).rejects.toThrow(ConflictException)
  })

  it('rejects non-cash 12xx ASSET COA and reads live ledger balance when coaAccountId is provided', async () => {
    const receivableCoa = makeCoa({
      id: 'coa-1201',
      code: '1201',
      name: 'Piutang SPP',
      type: 'ASSET',
      isPosting: true,
      isActive: true,
    })
    const cashCoa = makeCoa({
      id: 'coa-1104',
      code: '1104',
      name: 'Bank Mandiri',
      type: 'ASSET',
      isPosting: true,
      isActive: true,
    })

    const { useCase, ledger } = buildDeps({
      coaList: [receivableCoa, cashCoa],
      cashBalanceCents: 450_000_00n,
    })

    await expect(
      useCase.execute({
        code: 'B_AR',
        name: 'Wrong Asset',
        type: 'BANK',
        coaAccountId: receivableCoa.id,
      }),
    ).rejects.toThrow(BadRequestException)

    const created = await useCase.execute({
      code: 'BANK_MANDIRI',
      name: 'Bank Mandiri',
      type: 'BANK',
      coaAccountId: cashCoa.id,
    })

    expect(created.coaAccountId).toBe(cashCoa.id)
    expect(created.balanceCents).toBe(450_000_00n)
    expect(ledger.getBalancesSnapshot).toHaveBeenCalled()
  })
})
