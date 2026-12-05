import {
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../../fund/domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import { PostManualJournalUseCase } from './post-manual-journal.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const EXP_COA_ID = '33333333-3333-4333-8333-333333335106'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const FUND_PPDB_ID = '44444444-4444-4444-8444-444444444402'
const FUND_INACTIVE_ID = '44444444-4444-4444-8444-444444444405'
const CAT_SPP_OUTFLOW_ID = '55555555-5555-4555-8555-555555555501'
const CAT_INACTIVE_ID = '55555555-5555-4555-8555-555555555502'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const ENTRY_DATE = new Date('2026-12-04T00:00:00.000Z')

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
    id: FUND_INACTIVE_ID,
    code: 'LAMA',
    name: 'Pos Nonaktif',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: false,
    sortOrder: 3,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
]

const CATEGORIES: TransactionCategory[] = [
  {
    id: CAT_SPP_OUTFLOW_ID,
    fundId: FUND_SPP_ID,
    code: 'OPERASIONAL_UTILITAS',
    name: 'Operasional & Utilitas Madrasah',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaAccountId: EXP_COA_ID,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: CAT_INACTIVE_ID,
    fundId: FUND_SPP_ID,
    code: 'OLD_CAT',
    name: 'Old Category',
    direction: 'OUTFLOW',
    scope: 'EXTERNAL',
    coaAccountId: EXP_COA_ID,
    isActive: false,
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
        id: 'entry-man-1',
        entryNumber: 'JU-202612-0002',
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

  const categories: ITransactionCategoryRepository = {
    findAllByFund: vi.fn(),
    findById: vi.fn((id) =>
      Promise.resolve(CATEGORIES.find((cat) => cat.id === id) ?? null),
    ),
    findByIdInFund: vi.fn(),
    findByCodeInFund: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new PostManualJournalUseCase(
    ledger,
    funds,
    categories,
    auditLog,
  )

  return { useCase, ledger, funds, categories, auditLog, postedInputs }
}

describe('PostManualJournalUseCase', () => {
  it('posts a MANUAL_ADJUSTMENT journal with JU prefix, checkBalances: true, and writes audit log', async () => {
    const { useCase, postedInputs, auditLog } = createHarness()

    const result = await useCase.execute({
      entryDate: ENTRY_DATE,
      description: '  Penyesuaian biaya listrik Desember  ',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: EXP_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: CAT_SPP_OUTFLOW_ID,
          debitCents: 250_000_00n,
          creditCents: 0n,
          memo: '  Tagihan PLN  ',
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 250_000_00n,
        },
      ],
    })

    expect(result.sourceType).toBe('MANUAL_ADJUSTMENT')
    expect(postedInputs).toHaveLength(1)
    expect(postedInputs[0]).toMatchObject({
      entryDate: ENTRY_DATE,
      description: 'Penyesuaian biaya listrik Desember',
      sourceType: 'MANUAL_ADJUSTMENT',
      docPrefix: 'JU',
      createdBy: ACTOR_ID,
      checkBalances: true,
      lines: [
        {
          accountId: EXP_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: CAT_SPP_OUTFLOW_ID,
          debitCents: 250_000_00n,
          creditCents: 0n,
          memo: 'Tagihan PLN',
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: null,
          debitCents: 0n,
          creditCents: 250_000_00n,
          memo: null,
        },
      ],
    })

    expect(auditLog.create).toHaveBeenCalledWith({
      userId: ACTOR_ID,
      action: 'finance-journals.post-manual',
      resource: 'finance-journals',
      resourceId: 'entry-man-1',
      metadata: {
        entryNumber: 'JU-202612-0002',
        sourceType: 'MANUAL_ADJUSTMENT',
        entryDate: '2026-12-04',
      },
    })
  })

  it('rejects empty description or fewer than 2 lines before invoking ledger', async () => {
    const { useCase, ledger } = createHarness()

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: '   ',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Single line',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'UNBALANCED_JOURNAL' })

    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('rejects unknown or inactive funds and invalid/mismatched categories', async () => {
    const { useCase, ledger } = createHarness()

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Missing fund',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: '99999999-9999-4999-8999-999999999999',
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_00n,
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
            accountId: EXP_COA_ID,
            fundId: FUND_INACTIVE_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Unknown category',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            categoryId: '99999999-9999-4999-8999-999999999997',
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Inactive category',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            categoryId: CAT_INACTIVE_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Category fund mismatch',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_PPDB_ID,
            categoryId: CAT_SPP_OUTFLOW_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_PPDB_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)

    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('propagates ledger balance and period conflicts without writing audit log', async () => {
    const { useCase, ledger, auditLog } = createHarness()
    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Insufficient balance'),
    )

    await expect(
      useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Overdrawn manual credit',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 500_000_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 500_000_00n,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('still returns the posted journal and logs error when audit write fails after commit', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        entryDate: ENTRY_DATE,
        description: 'Manual entry during audit outage',
        actorId: ACTOR_ID,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 100_000_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_SPP_ID,
            debitCents: 0n,
            creditCents: 100_000_00n,
          },
        ],
      })

      expect(result.id).toBe('entry-man-1')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
