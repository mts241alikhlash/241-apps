import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../domain/entities/savings.entity.js'
import type {
  CreateSavingsTransactionRepoInput,
  ISavingsRepository,
} from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'
import { WithdrawSavingsUseCase } from './withdraw-savings.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const USER_ID = '22222222-2222-4222-8222-222222222222'
const STUDENT_ID = '33333333-3333-4333-8333-333333333333'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const CASH_ACCOUNT: CashAccount = {
  id: 'cash-1',
  code: 'KAS_TUNAI',
  name: 'Kas Tunai',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: 'coa-1101',
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const TABUNGAN_FUND: Fund = {
  id: 'fund-tabungan',
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  description: null,
  isSystem: true,
  isActive: true,
  sortOrder: 4,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const LIABILITY_2101: Account = {
  id: 'coa-2101',
  code: '2101',
  name: 'Utang Titipan Tabungan Santri',
  type: 'LIABILITY',
  normalBalance: 'CREDIT',
  restriction: null,
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function createHarness(options?: {
  account?: StudentSavingsAccountRecord | null
  studentExists?: boolean
}) {
  const callOrder: string[] = []
  const postedJournals: PostJournalInput[] = []
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput) => {
      callOrder.push('postJournal')
      postedJournals.push(input)
      return Promise.resolve({
        id: 'j-wdr-1',
        entryNumber: 'TAB-202612-0002',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: null,
        status: 'POSTED' as const,
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const defaultAccount: StudentSavingsAccountRecord = {
    id: 'sav-acc-1',
    userId: USER_ID,
    currentBalanceCents: 100_000_00n,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
  }
  const account =
    options?.account === undefined ? defaultAccount : options.account

  const savings: ISavingsRepository = {
    findPaginatedAccounts: vi.fn(),
    sumTotalLiability: vi.fn(),
    findAccountByUserId: vi.fn(),
    findOrCreateAccountForUpdate: vi.fn(),
    findAccountByUserIdForUpdate: vi.fn(() => {
      callOrder.push('findAccountByUserIdForUpdate')
      return Promise.resolve(account)
    }),
    findAccountByTransactionIdForUpdate: vi.fn(),
    findTransactionById: vi.fn(),
    findPaginatedTransactions: vi.fn(),
    recordTransactionAndRecalculate: vi.fn(
      (
        input: CreateSavingsTransactionRepoInput,
      ): Promise<StudentSavingsTransactionRecord> => {
        callOrder.push('recordTransactionAndRecalculate')
        return Promise.resolve({
          id: input.id,
          slipNumber: input.slipNumber,
          savingsAccountId: input.savingsAccountId,
          transactionDate: input.transactionDate,
          type: input.type,
          cashAccountId: input.cashAccountId,
          amountCents: input.amountCents,
          balanceAfterCents: input.balanceAfterCents,
          note: input.note,
          status: 'POSTED',
          voidReason: null,
          processedBy: input.processedBy,
          journalEntryId: input.journalEntryId,
          createdAt: NOW,
          updatedAt: NOW,
        })
      },
    ),
    markVoidedAndRecalculate: vi.fn(),
    findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
  }

  const studentExists = options?.studentExists ?? true
  const studentLookup: IStudentLookupPort = {
    searchStudents: vi.fn(),
    findStudentIdByUserId: vi
      .fn()
      .mockResolvedValue(studentExists ? STUDENT_ID : null),
    listByIds: vi.fn().mockResolvedValue(
      studentExists
        ? [
            {
              id: STUDENT_ID,
              userId: USER_ID,
              nis: '241001',
              fullName: 'Ahmad',
            },
          ]
        : [],
    ),
    searchEnrollments: vi.fn(),
  }

  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(CASH_ACCOUNT),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByCode: vi.fn().mockResolvedValue(TABUNGAN_FUND),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const accounts: IAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByCode: vi.fn().mockResolvedValue(LIABILITY_2101),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn(),
    getUsage: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const refs = new SavingsReferenceService(
    studentLookup,
    cashAccounts,
    funds,
    accounts,
  )
  const useCase = new WithdrawSavingsUseCase(ledger, savings, refs, auditLog)

  return { useCase, callOrder, postedJournals, savings, ledger, auditLog }
}

describe('WithdrawSavingsUseCase', () => {
  it('locks account BEFORE postJournal, posts SAVINGS_WITHDRAWAL with checkBalances: true, updates balance, and audits', async () => {
    const { useCase, callOrder, postedJournals, auditLog } = createHarness()

    const result = await useCase.execute({
      userId: USER_ID,
      transactionDate: NOW,
      cashAccountId: 'cash-1',
      amountCents: 80_000_00n,
      note: 'Tarik tunai',
      actorId: ACTOR_ID,
    })

    expect(result.slipNumber).toBe('TAB-202612-0002')
    expect(result.type).toBe('WITHDRAWAL')
    expect(result.balanceAfterCents).toBe(20_000_00n)
    expect(callOrder).toEqual([
      'findAccountByUserIdForUpdate',
      'postJournal',
      'recordTransactionAndRecalculate',
    ])
    expect(postedJournals[0]).toMatchObject({
      docPrefix: 'TAB',
      sourceType: 'SAVINGS_WITHDRAWAL',
      checkBalances: true,
      lines: [
        {
          accountId: 'coa-2101',
          fundId: 'fund-tabungan',
          debitCents: 80_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'coa-1101',
          fundId: 'fund-tabungan',
          debitCents: 0n,
          creditCents: 80_000_00n,
        },
      ],
    })
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-savings.withdraw',
        resource: 'finance-savings',
      }),
    )
  })

  it('rejects missing savings account with 404 and insufficient savings balance with 409 INSUFFICIENT_SAVINGS_BALANCE', async () => {
    const missing = createHarness({ account: null })
    await expect(
      missing.useCase.execute({
        userId: USER_ID,
        transactionDate: NOW,
        cashAccountId: 'cash-1',
        amountCents: 50_000_00n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)
    expect(missing.ledger.postJournal).not.toHaveBeenCalled()

    const short = createHarness()
    await expect(
      short.useCase.execute({
        userId: USER_ID,
        transactionDate: NOW,
        cashAccountId: 'cash-1',
        amountCents: 150_000_00n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_SAVINGS_BALANCE' })
    expect(short.ledger.postJournal).not.toHaveBeenCalled()
  })

  it('propagates 409 INSUFFICIENT_BALANCE from ledger when cash account or TABUNGAN pool is short', async () => {
    const { useCase, ledger, savings, auditLog } = createHarness()
    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Short cash account'),
    )

    await expect(
      useCase.execute({
        userId: USER_ID,
        transactionDate: NOW,
        cashAccountId: 'cash-1',
        amountCents: 50_000_00n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    expect(savings.recordTransactionAndRecalculate).not.toHaveBeenCalled()
    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('rejects non-positive amount with 400 and unknown student with 404 before opening tx', async () => {
    const { useCase, ledger } = createHarness({ studentExists: false })

    await expect(
      useCase.execute({
        userId: USER_ID,
        transactionDate: NOW,
        cashAccountId: 'cash-1',
        amountCents: -100n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        userId: USER_ID,
        transactionDate: NOW,
        cashAccountId: 'cash-1',
        amountCents: 10_000_00n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    expect(ledger.withTransaction).not.toHaveBeenCalled()
  })
})
