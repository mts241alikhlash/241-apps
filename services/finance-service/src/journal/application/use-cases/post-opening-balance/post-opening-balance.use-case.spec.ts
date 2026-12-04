import {
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import { PostOpeningBalanceUseCase } from './post-opening-balance.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const AR_OTHER_COA_ID = '33333333-3333-4333-8333-333333331209'
const AP_COA_ID = '33333333-3333-4333-8333-333333332102'
const NET_UNRESTRICTED_COA_ID = '33333333-3333-4333-8333-333333333101'
const NET_RESTRICTED_COA_ID = '33333333-3333-4333-8333-333333333201'
const HEADER_COA_ID = '33333333-3333-4333-8333-333333331100'
const INACTIVE_COA_ID = '33333333-3333-4333-8333-333333335109'

const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const FUND_PPDB_ID = '44444444-4444-4444-8444-444444444402'
const FUND_UJIAN_ID = '44444444-4444-4444-8444-444444444403'
const FUND_SAVINGS_ID = '44444444-4444-4444-8444-444444444404'
const FUND_INACTIVE_ID = '44444444-4444-4444-8444-444444444405'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const ENTRY_DATE = new Date('2026-12-04T00:00:00.000Z')

const ACCOUNTS: Account[] = [
  {
    id: CASH_COA_ID,
    code: '1101',
    name: 'Kas Tunai Bendahara',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: HEADER_COA_ID,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: AR_OTHER_COA_ID,
    code: '1209',
    name: 'Piutang Santri Lainnya',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: AP_COA_ID,
    code: '2102',
    name: 'Utang Usaha / Beban Yang Masih Harus Dibayar',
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
  },
  {
    id: NET_UNRESTRICTED_COA_ID,
    code: '3101',
    name: 'Aset Neto Tanpa Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'UNRESTRICTED',
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: NET_RESTRICTED_COA_ID,
    code: '3201',
    name: 'Aset Neto Dengan Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: HEADER_COA_ID,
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
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: INACTIVE_COA_ID,
    code: '5199',
    name: 'Beban Nonaktif',
    type: 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: false,
    isActive: false,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
]

const FUNDS: Fund[] = [
  {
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
  {
    id: FUND_PPDB_ID,
    code: 'PPDB',
    name: 'PPDB',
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
  {
    id: FUND_UJIAN_ID,
    code: 'UJIAN',
    name: 'Ujian',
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
  {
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
  {
    id: FUND_INACTIVE_ID,
    code: 'LAMA',
    name: 'Pos Nonaktif',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: false,
    sortOrder: 5,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
]

function createHarness() {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedInputs: PostJournalInput[] = []

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput): Promise<PostedJournal> => {
      postedInputs.push(input)
      return Promise.resolve({
        id: 'entry-open-1',
        entryNumber: 'JU-202612-0001',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: input.sourceRef ?? null,
        status: 'POSTED',
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: input.lines.map((line, index) => ({
          id: `line-${index + 1}`,
          lineOrder: index + 1,
          accountId: line.accountId,
          fundId: line.fundId ?? null,
          categoryId: line.categoryId ?? null,
          debitCents: line.debitCents,
          creditCents: line.creditCents,
          memo: line.memo ?? null,
        })),
      })
    }),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const accounts: IAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn((ids) =>
      Promise.resolve(ACCOUNTS.filter((acc) => ids.includes(acc.id))),
    ),
    findByCode: vi.fn((code) =>
      Promise.resolve(ACCOUNTS.find((acc) => acc.code === code) ?? null),
    ),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn(),
    getUsage: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn((ids) =>
      Promise.resolve(FUNDS.filter((fund) => ids.includes(fund.id))),
    ),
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

  const useCase = new PostOpeningBalanceUseCase(
    ledger,
    accounts,
    funds,
    auditLog,
  )

  return { useCase, ledger, accounts, funds, auditLog, postedInputs }
}

describe('PostOpeningBalanceUseCase', () => {
  it('auto-generates 3101 for UNRESTRICTED and un-funded lines and 3201 per RESTRICTED fund', async () => {
    const { useCase, postedInputs, auditLog } = createHarness()

    const result = await useCase.execute({
      entryDate: ENTRY_DATE,
      description: '  Saldo awal migrasi Excel  ',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 1_000_000_00n,
          creditCents: 0n,
          memo: 'Kas SPP',
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_PPDB_ID,
          debitCents: 500_000_00n,
          creditCents: 0n,
          memo: 'Kas PPDB',
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_UJIAN_ID,
          debitCents: 300_000_00n,
          creditCents: 0n,
          memo: 'Kas Ujian',
        },
        {
          accountId: AR_OTHER_COA_ID,
          fundId: null,
          debitCents: 400_000_00n,
          creditCents: 0n,
        },
        {
          accountId: AP_COA_ID,
          fundId: null,
          debitCents: 0n,
          creditCents: 150_000_00n,
        },
      ],
    })

    expect(result.sourceType).toBe('OPENING_BALANCE')
    expect(postedInputs).toHaveLength(1)
    const sent = postedInputs[0]
    expect(sent.sourceType).toBe('OPENING_BALANCE')
    expect(sent.docPrefix).toBe('JU')
    expect(sent.description).toBe('Saldo awal migrasi Excel')
    expect(sent.checkBalances).toBe(true)

    expect(sent.lines).toHaveLength(9)
    const offsets = sent.lines.slice(5)
    expect(offsets).toEqual([
      {
        accountId: NET_UNRESTRICTED_COA_ID,
        fundId: FUND_SPP_ID,
        debitCents: 0n,
        creditCents: 1_000_000_00n,
        memo: 'Auto-offset opening balance equity',
      },
      {
        accountId: NET_RESTRICTED_COA_ID,
        fundId: FUND_PPDB_ID,
        debitCents: 0n,
        creditCents: 500_000_00n,
        memo: 'Auto-offset opening balance equity',
      },
      {
        accountId: NET_RESTRICTED_COA_ID,
        fundId: FUND_UJIAN_ID,
        debitCents: 0n,
        creditCents: 300_000_00n,
        memo: 'Auto-offset opening balance equity',
      },
      {
        accountId: NET_UNRESTRICTED_COA_ID,
        fundId: null,
        debitCents: 0n,
        creditCents: 250_000_00n,
        memo: 'Auto-offset opening balance equity',
      },
    ])

    const totalDebit = sent.lines.reduce((sum, l) => sum + l.debitCents, 0n)
    const totalCredit = sent.lines.reduce((sum, l) => sum + l.creditCents, 0n)
    expect(totalDebit).toBe(2_200_000_00n)
    expect(totalCredit).toBe(2_200_000_00n)

    expect(auditLog.create).toHaveBeenCalledWith({
      userId: ACTOR_ID,
      action: 'finance-journals.post-opening-balance',
      resource: 'finance-journals',
      resourceId: 'entry-open-1',
      metadata: {
        entryNumber: 'JU-202612-0001',
        sourceType: 'OPENING_BALANCE',
        entryDate: '2026-12-04',
      },
    })
  })

  it('generates debit offset on 3101 or 3201 when net credit exceeds debit and omits zero-net offsets', async () => {
    const { useCase, postedInputs } = createHarness()

    await useCase.execute({
      entryDate: ENTRY_DATE,
      description: 'Mixed liabilities and balanced fund',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: AP_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 200_000_00n,
        },
        {
          accountId: AP_COA_ID,
          fundId: FUND_PPDB_ID,
          debitCents: 0n,
          creditCents: 120_000_00n,
        },
      ],
    })

    const sent = postedInputs[0]
    expect(sent.lines).toHaveLength(4)
    expect(sent.lines[3]).toEqual({
      accountId: NET_RESTRICTED_COA_ID,
      fundId: FUND_PPDB_ID,
      debitCents: 120_000_00n,
      creditCents: 0n,
      memo: 'Auto-offset opening balance equity',
    })
  })

  it('omits all offset lines when input lines net to zero in every bucket', async () => {
    const { useCase, postedInputs, accounts } = createHarness()

    await useCase.execute({
      entryDate: ENTRY_DATE,
      description: 'Self-balanced opening',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 500_000_00n,
          creditCents: 0n,
        },
        {
          accountId: AP_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
      ],
    })

    expect(postedInputs[0].lines).toHaveLength(2)
    expect(accounts.findByCode).not.toHaveBeenCalled()
  })

  it('rejects any line referencing a SAVINGS fund with 409 SAVINGS_OPENING_USE_SUBLEDGER', async () => {
    const { useCase, ledger, auditLog } = createHarness()

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Attempt savings opening',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SAVINGS_ID,
            debitCents: 250_000_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'SAVINGS_OPENING_USE_SUBLEDGER',
    })

    let caught: unknown
    try {
      await useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Attempt savings opening',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SAVINGS_ID,
            debitCents: 250_000_00n,
            creditCents: 0n,
          },
        ],
      })
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(ApiConflictException)
    expect(ledger.postJournal).not.toHaveBeenCalled()
    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('rejects input lines directly targeting 3101 or 3201 to prevent double-counting', async () => {
    const { useCase, ledger } = createHarness()

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Direct 3101 line',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_000_00n,
            creditCents: 0n,
          },
          {
            accountId: NET_UNRESTRICTED_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_000_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Direct 3201 line',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: NET_RESTRICTED_COA_ID,
            fundId: FUND_PPDB_ID,
            debitCents: 0n,
            creditCents: 100_000_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('rejects empty description, empty lines, invalid line amounts, unknown/inactive account or fund', async () => {
    const { useCase } = createHarness()

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: '   ',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Empty lines',
        actorId: ACTOR_ID,
        lines: [],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Zero line',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Both positive',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Missing account',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: '99999999-9999-4999-8999-999999999999',
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Header account',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: HEADER_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Inactive account',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: INACTIVE_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Missing fund',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: '99999999-9999-4999-8999-999999999998',
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Inactive fund',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_INACTIVE_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('still returns the posted journal and logs error when audit write fails after commit', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service unreachable'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Opening with audit outage',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_000_00n,
            creditCents: 0n,
          },
        ],
      })

      expect(result.id).toBe('entry-open-1')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
