import {
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import type {
  CreateCashTransferRepoInput,
  ICashTransferRepository,
} from '../../../domain/repositories/cash-transfer.repository.js'
import { CreateCashTransferUseCase } from './create-cash-transfer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const FROM_CASH_ID = '22222222-2222-4222-8222-222222222201'
const TO_CASH_ID = '22222222-2222-4222-8222-222222222202'
const FROM_COA_ID = '33333333-3333-4333-8333-333333331101'
const TO_COA_ID = '33333333-3333-4333-8333-333333331102'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const TX_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T01:00:00.000Z')

function createHarness(fundBalanceCents = 1_000_000_00n) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedInputs: PostJournalInput[] = []

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    nextDocumentNumber: vi.fn().mockResolvedValue('KT-202612-0001'),
    assertOpenPeriod: vi.fn(),
    postJournal: vi.fn((input: PostJournalInput): Promise<PostedJournal> => {
      postedInputs.push(input)
      return Promise.resolve({
        id: 'j-ct-1',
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
    getBalancesSnapshot: vi.fn().mockResolvedValue({
      cashAccountBalances: new Map([[TO_CASH_ID, 500_000_00n]]),
      fundCashBalances: new Map([[FUND_SPP_ID, fundBalanceCents]]),
    }),
  }

  const cashTransfers: ICashTransferRepository = {
    findPaginated: vi.fn(),
    findByIdForUpdate: vi.fn(),
    create: vi.fn(
      (input: CreateCashTransferRepoInput): Promise<CashTransferRecord> =>
        Promise.resolve({
          id: input.id,
          documentNumber: input.documentNumber,
          transferDate: input.transferDate,
          fromCashAccountId: input.fromCashAccountId,
          toCashAccountId: input.toCashAccountId,
          fundId: input.fundId,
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

  const cashAccountBase: Omit<
    CashAccount,
    'id' | 'code' | 'name' | 'coaAccountId' | 'isDefault'
  > = {
    type: 'CASH',
    bankName: null,
    accountNumber: null,
    accountHolder: null,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  }

  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn((id: string): Promise<CashAccount | null> => {
      if (id === FROM_CASH_ID) {
        return Promise.resolve({
          ...cashAccountBase,
          id: FROM_CASH_ID,
          code: 'KAS_TUNAI',
          name: 'Kas Tunai',
          coaAccountId: FROM_COA_ID,
          isDefault: true,
        })
      }
      if (id === TO_CASH_ID) {
        return Promise.resolve({
          ...cashAccountBase,
          id: TO_CASH_ID,
          code: 'BANK_BSI',
          name: 'Bank BSI',
          type: 'BANK',
          coaAccountId: TO_COA_ID,
          isDefault: false,
        })
      }
      return Promise.resolve(null)
    }),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue({
      id: FUND_SPP_ID,
      kind: 'OPERATIONAL',
      isActive: true,
    }),
    findByIds: vi.fn(),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new CreateCashTransferUseCase(
    ledger,
    cashTransfers,
    cashAccounts,
    funds,
    auditLog,
  )

  return {
    useCase,
    ledger,
    cashTransfers,
    cashAccounts,
    auditLog,
    postedInputs,
  }
}

describe('CreateCashTransferUseCase', () => {
  it('posts KT-YYYYMM-NNNN CASH_TRANSFER with Dr toCash / Cr fromCash [fundId] and verifies fund balance', async () => {
    const { useCase, postedInputs, ledger, auditLog } =
      createHarness(600_000_00n)

    const result = await useCase.execute({
      transferDate: TX_DATE,
      fromCashAccountId: FROM_CASH_ID,
      toCashAccountId: TO_CASH_ID,
      fundId: FUND_SPP_ID,
      amountCents: 500_000_00n,
      description: '  Setor tunai ke Bank BSI  ',
      actorId: ACTOR_ID,
    })

    expect(result.documentNumber).toBe('KT-202612-0001')
    expect(result.status).toBe('POSTED')
    expect(postedInputs[0]).toMatchObject({
      sourceType: 'CASH_TRANSFER',
      entryNumber: 'KT-202612-0001',
      checkBalances: true,
      lines: [
        {
          accountId: TO_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 500_000_00n,
          creditCents: 0n,
        },
        {
          accountId: FROM_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
      ],
    })
    expect(ledger.getBalancesSnapshot).toHaveBeenCalledWith(
      [],
      [FUND_SPP_ID],
      expect.anything(),
    )
    expect(auditLog.create).toHaveBeenCalled()
  })

  it('rejects with 409 INSUFFICIENT_BALANCE when fund cash balance is short even if fromCashAccount is sufficient', async () => {
    const { useCase, cashTransfers } = createHarness(100_000_00n)

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        fromCashAccountId: FROM_CASH_ID,
        toCashAccountId: TO_CASH_ID,
        fundId: FUND_SPP_ID,
        amountCents: 500_000_00n,
        description: 'Fund balance too low',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    expect(cashTransfers.create).not.toHaveBeenCalled()
  })

  it('rejects identical cash accounts with 400 and missing account with 404', async () => {
    const { useCase, cashAccounts } = createHarness()

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        fromCashAccountId: FROM_CASH_ID,
        toCashAccountId: FROM_CASH_ID,
        fundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Same account',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(cashAccounts.findById).mockResolvedValueOnce(null)
    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        fromCashAccountId: FROM_CASH_ID,
        toCashAccountId: TO_CASH_ID,
        fundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Missing account',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('propagates 409 INSUFFICIENT_BALANCE from postJournal when fromCashAccount is short', async () => {
    const { useCase, ledger, cashTransfers } = createHarness()
    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Short cash account'),
    )

    await expect(
      useCase.execute({
        transferDate: TX_DATE,
        fromCashAccountId: FROM_CASH_ID,
        toCashAccountId: TO_CASH_ID,
        fundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Short source account',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
    expect(cashTransfers.create).not.toHaveBeenCalled()
  })

  it('still returns created transfer when audit write fails after commit', async () => {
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
        fromCashAccountId: FROM_CASH_ID,
        toCashAccountId: TO_CASH_ID,
        fundId: FUND_SPP_ID,
        amountCents: 100_000_00n,
        description: 'Transfer during audit outage',
        actorId: ACTOR_ID,
      })
      expect(result.status).toBe('POSTED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
