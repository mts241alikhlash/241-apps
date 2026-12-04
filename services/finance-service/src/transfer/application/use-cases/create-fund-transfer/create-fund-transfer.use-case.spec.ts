import {
  BadRequestException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import type {
  CreateFundTransferRepoInput,
  IFundTransferRepository,
} from '../../../domain/repositories/fund-transfer.repository.js'
import { CreateFundTransferUseCase } from './create-fund-transfer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_ACCOUNT_ID = '22222222-2222-4222-8222-222222222201'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const COA_3101_ID = '33333333-3333-4333-8333-333333333101'
const COA_3201_ID = '33333333-3333-4333-8333-333333333201'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const FUND_UJIAN_ID = '44444444-4444-4444-8444-444444444402'
const FUND_PPDB_ID = '44444444-4444-4444-8444-444444444403'
const FUND_SAVINGS_ID = '44444444-4444-4444-8444-444444444404'
const TX_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T01:00:00.000Z')

const FUNDS: Record<string, Fund> = {
  [FUND_SPP_ID]: {
    id: FUND_SPP_ID,
    code: 'SPP',
    name: 'SPP & Operasional',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 1,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  [FUND_UJIAN_ID]: {
    id: FUND_UJIAN_ID,
    code: 'UJIAN',
    name: 'Ujian',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 2,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  [FUND_PPDB_ID]: {
    id: FUND_PPDB_ID,
    code: 'PPDB',
    name: 'PPDB',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 3,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  [FUND_SAVINGS_ID]: {
    id: FUND_SAVINGS_ID,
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
  },
}

function createHarness() {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedInputs: PostJournalInput[] = []

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    nextDocumentNumber: vi.fn().mockResolvedValue('KT-202612-0001'),
    assertOpenPeriod: vi.fn(),
    postJournal: vi.fn((input: PostJournalInput): Promise<PostedJournal> => {
      postedInputs.push(input)
      return Promise.resolve({
        id: 'j-ft-1',
        entryNumber: input.entryNumber ?? 'KT-202612-0001',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: null,
        status: 'POSTED',
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    getBalancesSnapshot: vi.fn(),
  }

  const fundTransfers: IFundTransferRepository = {
    findPaginated: vi.fn(),
    findByIdForUpdate: vi.fn(),
    create: vi.fn(
      (input: CreateFundTransferRepoInput): Promise<FundTransferRecord> =>
        Promise.resolve({
          id: input.id,
          documentNumber: input.documentNumber,
          transferDate: input.transferDate,
          cashAccountId: input.cashAccountId,
          fromFundId: input.fromFundId,
          toFundId: input.toFundId,
          amountCents: input.amountCents,
          description: input.description,
          status: 'POSTED',
          createdBy: input.createdBy,
          voidReason: null,
          journalEntryId: input.journalEntryId,
          createdAt: NOW,
          updatedAt: NOW,
        }),
    ),
    markVoided: vi.fn(),
  }

  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue({
      id: CASH_ACCOUNT_ID,
      coaAccountId: CASH_COA_ID,
      isActive: true,
    }),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn((id: string) => Promise.resolve(FUNDS[id] ?? null)),
    findByIds: vi.fn(),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const equityAccountBase: Omit<
    Account,
    'id' | 'code' | 'name' | 'restriction'
  > = {
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  }

  const accounts: IAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByCode: vi.fn((code: string): Promise<Account | null> => {
      if (code === '3101') {
        return Promise.resolve({
          ...equityAccountBase,
          id: COA_3101_ID,
          code: '3101',
          name: 'Aset Neto Tanpa Pembatasan',
          restriction: 'UNRESTRICTED',
        })
      }
      if (code === '3201') {
        return Promise.resolve({
          ...equityAccountBase,
          id: COA_3201_ID,
          code: '3201',
          name: 'Aset Neto Dengan Pembatasan',
          restriction: 'RESTRICTED',
        })
      }
      return Promise.resolve(null)
    }),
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

  const useCase = new CreateFundTransferUseCase(
    ledger,
    fundTransfers,
    cashAccounts,
    funds,
    accounts,
    auditLog,
  )

  return {
    useCase,
    ledger,
    fundTransfers,
    accounts,
    auditLog,
    postedInputs,
  }
}

describe('CreateFundTransferUseCase', () => {
  it('forbids SAVINGS on either fromFund or toFund with 409 SAVINGS_TRANSFER_FORBIDDEN', async () => {
    const { useCase, ledger } = createHarness()

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fromFundId: FUND_SAVINGS_ID,
        toFundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Out of savings',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'SAVINGS_TRANSFER_FORBIDDEN' })

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fromFundId: FUND_SPP_ID,
        toFundId: FUND_SAVINGS_ID,
        amountCents: 100_000_00n,
        description: 'Into savings',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'SAVINGS_TRANSFER_FORBIDDEN' })

    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('posts 2 lines only when both funds have the same restriction (RESTRICTED -> RESTRICTED)', async () => {
    const { useCase, postedInputs, accounts } = createHarness()

    const result = await useCase.execute({
      transferDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fromFundId: FUND_PPDB_ID,
      toFundId: FUND_UJIAN_ID,
      amountCents: 300_000_00n,
      description: 'Subsidi ujian dari PPDB',
      actorId: ACTOR_ID,
    })

    expect(result.documentNumber).toBe('KT-202612-0001')
    expect(accounts.findByCode).not.toHaveBeenCalled()
    expect(postedInputs[0]).toMatchObject({
      sourceType: 'FUND_TRANSFER',
      checkBalances: true,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_UJIAN_ID,
          debitCents: 300_000_00n,
          creditCents: 0n,
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_PPDB_ID,
          debitCents: 0n,
          creditCents: 300_000_00n,
        },
      ],
    })
  })

  it('appends 3101 -> 3201 reclassification lines when transferring UNRESTRICTED -> RESTRICTED', async () => {
    const { useCase, postedInputs } = createHarness()

    await useCase.execute({
      transferDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fromFundId: FUND_SPP_ID,
      toFundId: FUND_UJIAN_ID,
      amountCents: 450_000_00n,
      description: 'Subsidi ujian dari SPP',
      actorId: ACTOR_ID,
    })

    expect(postedInputs[0].lines).toEqual([
      {
        accountId: CASH_COA_ID,
        fundId: FUND_UJIAN_ID,
        debitCents: 450_000_00n,
        creditCents: 0n,
        memo: 'Subsidi ujian dari SPP',
      },
      {
        accountId: CASH_COA_ID,
        fundId: FUND_SPP_ID,
        debitCents: 0n,
        creditCents: 450_000_00n,
        memo: 'Subsidi ujian dari SPP',
      },
      {
        accountId: COA_3101_ID,
        fundId: FUND_SPP_ID,
        debitCents: 450_000_00n,
        creditCents: 0n,
        memo: 'Subsidi ujian dari SPP',
      },
      {
        accountId: COA_3201_ID,
        fundId: FUND_UJIAN_ID,
        debitCents: 0n,
        creditCents: 450_000_00n,
        memo: 'Subsidi ujian dari SPP',
      },
    ])
  })

  it('appends 3201 -> 3101 reclassification lines when transferring RESTRICTED -> UNRESTRICTED', async () => {
    const { useCase, postedInputs } = createHarness()

    await useCase.execute({
      transferDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fromFundId: FUND_UJIAN_ID,
      toFundId: FUND_SPP_ID,
      amountCents: 200_000_00n,
      description: 'Pengembalian sisa dana ke SPP',
      actorId: ACTOR_ID,
    })

    expect(postedInputs[0].lines.slice(2)).toEqual([
      {
        accountId: COA_3201_ID,
        fundId: FUND_UJIAN_ID,
        debitCents: 200_000_00n,
        creditCents: 0n,
        memo: 'Pengembalian sisa dana ke SPP',
      },
      {
        accountId: COA_3101_ID,
        fundId: FUND_SPP_ID,
        debitCents: 0n,
        creditCents: 200_000_00n,
        memo: 'Pengembalian sisa dana ke SPP',
      },
    ])
  })

  it('propagates 409 INSUFFICIENT_BALANCE when fromFund cash balance is short and rejects same fund with 400', async () => {
    const { useCase, ledger, fundTransfers } = createHarness()

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fromFundId: FUND_SPP_ID,
        toFundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Same fund',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Short fromFund'),
    )
    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fromFundId: FUND_SPP_ID,
        toFundId: FUND_UJIAN_ID,
        amountCents: 999_000_00n,
        description: 'Short fund',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
    expect(fundTransfers.create).not.toHaveBeenCalled()
  })

  it('still returns created fund transfer when audit write fails', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        transferDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fromFundId: FUND_PPDB_ID,
        toFundId: FUND_UJIAN_ID,
        amountCents: 100_000_00n,
        description: 'Audit outage test',
        actorId: ACTOR_ID,
      })
      expect(result.status).toBe('POSTED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
