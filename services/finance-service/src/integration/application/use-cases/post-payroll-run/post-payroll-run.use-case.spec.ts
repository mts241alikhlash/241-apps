import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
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
import type {
  IPayrollRunsPort,
  PayrollRunRef,
} from '../../../../platform/payroll-runs/payroll-runs.port.js'
import type { PostedIntegrationJournalRef } from '../../../domain/entities/integration.entity.js'
import type { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'
import { IntegrationReferenceService } from '../../services/integration-reference.service.js'
import { PostPayrollRunUseCase } from './post-payroll-run.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111101'
const CASH_ID = '22222222-2222-4222-8222-222222222201'
const COA_CASH = '33333333-3333-4333-8333-333333331101'
const COA_5101 = '33333333-3333-4333-8333-333333335101'
const COA_4109 = '33333333-3333-4333-8333-333333334109'
const FUND_SPP = '44444444-4444-4444-8444-444444444401'
const FUND_BOS = '44444444-4444-4444-8444-444444444402'
const CAT_SPP_GAJI = '55555555-5555-4555-8555-555555555501'
const CAT_BOS_HONOR = '55555555-5555-4555-8555-555555555502'
const CAT_SPP_LAINNYA = '55555555-5555-4555-8555-555555555503'
const RUN_ORIG = '66666666-6666-4666-8666-666666666601'
const RUN_ADJ = '66666666-6666-4666-8666-666666666602'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const CASH_ACCOUNT: CashAccount = {
  id: CASH_ID,
  code: 'KAS_TUNAI',
  name: 'Kas Tunai',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: COA_CASH,
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const SPP_FUND: Fund = {
  id: FUND_SPP,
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
}

const BOS_FUND: Fund = {
  id: FUND_BOS,
  code: 'BOS',
  name: 'BOS',
  restriction: 'RESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 7,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const ACC_5101: Account = {
  id: COA_5101,
  code: '5101',
  name: 'Beban Penggajian & Honorarium',
  type: 'EXPENSE',
  normalBalance: 'DEBIT',
  restriction: null,
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const ACC_4109: Account = {
  ...ACC_5101,
  id: COA_4109,
  code: '4109',
  name: 'Pendapatan Lain-lain',
  type: 'REVENUE',
  normalBalance: 'CREDIT',
}

const CAT_SPP: TransactionCategory = {
  id: CAT_SPP_GAJI,
  fundId: FUND_SPP,
  code: 'GAJI_HONOR_PEGAWAI',
  name: 'Gaji & Honor Pegawai',
  direction: 'OUTFLOW',
  scope: 'INTERNAL',
  coaAccountId: COA_5101,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CAT_BOS: TransactionCategory = {
  id: CAT_BOS_HONOR,
  fundId: FUND_BOS,
  code: 'BELANJA_HONOR_BOS',
  name: 'Honorarium BOS',
  direction: 'OUTFLOW',
  scope: 'INTERNAL',
  coaAccountId: COA_5101,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CAT_SPP_OTHER_INFLOW: TransactionCategory = {
  id: CAT_SPP_LAINNYA,
  fundId: FUND_SPP,
  code: 'PEMASUKAN_LAINNYA',
  name: 'Pemasukan Lainnya',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: COA_4109,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function makeRun(
  overrides: Partial<PayrollRunRef> & { id: string },
): PayrollRunRef {
  return {
    year: 2026,
    month: 11,
    kind: 'ORIGINAL',
    sequence: 1,
    status: 'APPROVED',
    note: null,
    approvedAt: '2026-11-29T10:00:00.000Z',
    createdAt: '2026-11-28T09:00:00.000Z',
    totals: {
      employeeCount: 40,
      gross: '150000000',
      deductions: '3000000',
      net: '147000000',
    },
    ...overrides,
  }
}

function buildUseCase(options?: {
  runs?: PayrollRunRef[]
  posted?: PostedIntegrationJournalRef[]
  postJournalImpl?: (input: PostJournalInput) => Promise<PostedJournal>
  categoriesByFund?: Record<string, TransactionCategory[]>
}) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postJournal = vi.fn(
    options?.postJournalImpl ??
      ((input: PostJournalInput): Promise<PostedJournal> =>
        Promise.resolve({
          id: '77777777-7777-4777-8777-777777777701',
          entryNumber:
            input.docPrefix === 'KM' ? 'KM-202612-0001' : 'KK-202612-0001',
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
            id: `88888888-8888-4888-8888-88888888880${index + 1}`,
            lineOrder: index + 1,
            accountId: line.accountId,
            fundId: line.fundId ?? null,
            categoryId: line.categoryId ?? null,
            debitCents: line.debitCents,
            creditCents: line.creditCents,
            memo: line.memo ?? null,
          })),
        })),
  )

  const ledger = {
    withTransaction: vi.fn((fn: (t: LedgerTx) => Promise<unknown>) => fn(tx)),
    postJournal,
  } as unknown as ILedgerPort

  const payrollRuns: IPayrollRunsPort = {
    listRuns: vi.fn().mockResolvedValue(
      options?.runs ?? [
        makeRun({ id: RUN_ORIG, kind: 'ORIGINAL', sequence: 1 }),
        makeRun({
          id: RUN_ADJ,
          kind: 'ADJUSTMENT',
          sequence: 1,
          totals: {
            employeeCount: 40,
            gross: '150500000',
            deductions: '3000000',
            net: '147500000',
          },
        }),
      ],
    ),
  }

  const acquirePayrollPeriodLock = vi.fn().mockResolvedValue(undefined)
  const integrationJournals: IIntegrationJournalRepository = {
    findPostedBySourceRefs: vi.fn().mockResolvedValue(
      options?.posted ?? [
        {
          id: '99999999-9999-4999-8999-999999999901',
          entryNumber: 'KK-202612-0001',
          sourceId: RUN_ORIG,
          sourceRef: `PAYROLL_RUN:${RUN_ORIG}`,
          cashNetOutflowCents: 147_000_000_00n,
        },
      ],
    ),
    acquirePayrollPeriodLock,
  }

  const cashAccounts = {
    findById: vi.fn().mockResolvedValue(CASH_ACCOUNT),
  } as unknown as ICashAccountRepository
  const funds = {
    findByIds: vi.fn().mockResolvedValue([SPP_FUND, BOS_FUND]),
  } as unknown as IFundRepository
  const categories = {
    findAllByFund: vi.fn((fundId: string) => {
      if (options?.categoriesByFund) {
        return Promise.resolve(options.categoriesByFund[fundId] ?? [])
      }
      if (fundId === FUND_SPP) {
        return Promise.resolve([CAT_SPP, CAT_SPP_OTHER_INFLOW])
      }
      if (fundId === FUND_BOS) return Promise.resolve([CAT_BOS])
      return Promise.resolve([])
    }),
  } as unknown as ITransactionCategoryRepository
  const accounts = {
    findByCode: vi.fn((code: string) => {
      if (code === '5101') return Promise.resolve(ACC_5101)
      if (code === '4109') return Promise.resolve(ACC_4109)
      return Promise.resolve(null)
    }),
  } as unknown as IAccountRepository
  const auditLog = {
    create: vi.fn().mockResolvedValue(undefined),
  } as unknown as IAuditLogPort

  const refs = new IntegrationReferenceService(
    cashAccounts,
    funds,
    categories,
    accounts,
  )
  const useCase = new PostPayrollRunUseCase(
    payrollRuns,
    integrationJournals,
    ledger,
    refs,
    auditLog,
  )
  return {
    useCase,
    postJournal,
    acquirePayrollPeriodLock,
    auditLog,
    categories,
    tx,
  }
}

describe('PostPayrollRunUseCase', () => {
  it('posts positive ADJUSTMENT (seq 1) delta (+500k) with multi-fund split (SPP 300k + BOS 200k) and tx-scoped category lookup', async () => {
    const {
      useCase,
      postJournal,
      acquirePayrollPeriodLock,
      auditLog,
      categories,
      tx,
    } = buildUseCase()

    const result = await useCase.execute({
      payrollRunId: RUN_ADJ,
      cashAccountId: CASH_ID,
      transactionDate: NOW,
      allocations: [
        { fundId: FUND_SPP, amountCents: 300_000_00n },
        { fundId: FUND_BOS, amountCents: 200_000_00n },
      ],
      actorId: ACTOR_ID,
    })

    expect(acquirePayrollPeriodLock).toHaveBeenCalledWith(
      2026,
      11,
      expect.anything(),
    )
    expect(categories.findAllByFund).toHaveBeenCalledWith(
      FUND_SPP,
      { isActive: true },
      tx,
    )
    expect(categories.findAllByFund).toHaveBeenCalledWith(
      FUND_BOS,
      { isActive: true },
      tx,
    )
    expect(result.deltaNetCents).toBe(500_000_00n)
    expect(result.postedNetBeforeCents).toBe(147_000_000_00n)
    expect(result.postedNetAfterCents).toBe(147_500_000_00n)
    expect(postJournal).toHaveBeenCalledWith(
      expect.objectContaining({
        docPrefix: 'KK',
        sourceType: 'PAYROLL_IMPORT',
        sourceId: RUN_ADJ,
        sourceRef: `PAYROLL_RUN:${RUN_ADJ}`,
        checkBalances: true,
      }),
    )
    expect(auditLog.create).toHaveBeenCalledTimes(1)
  })

  it('rejects posting superseded ORIGINAL (seq 1) when ADJUSTMENT (seq 1) is APPROVED', async () => {
    const { useCase, postJournal } = buildUseCase()

    await expect(
      useCase.execute({
        payrollRunId: RUN_ORIG,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 147_000_000_00n }],
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'SUPERSEDED_PAYROLL_RUN' })
    expect(postJournal).not.toHaveBeenCalled()
  })

  it('rejects recoveryAccountCode when deltaNet is positive', async () => {
    const { useCase, postJournal } = buildUseCase()

    await expect(
      useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 500_000_00n }],
        recoveryAccountCode: '4109',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PAYROLL_ALLOCATION' })
    expect(postJournal).not.toHaveBeenCalled()
  })

  it('rejects ALREADY_IMPORTED when run already has a POSTED journal and rejects zero-delta runs', async () => {
    const alreadyImported = buildUseCase({
      posted: [
        {
          id: '99999999-9999-4999-8999-999999999901',
          entryNumber: 'KK-202612-0001',
          sourceId: RUN_ORIG,
          sourceRef: `PAYROLL_RUN:${RUN_ORIG}`,
          cashNetOutflowCents: 147_000_000_00n,
        },
        {
          id: '99999999-9999-4999-8999-999999999902',
          entryNumber: 'KK-202612-0002',
          sourceId: RUN_ADJ,
          sourceRef: `PAYROLL_RUN:${RUN_ADJ}`,
          cashNetOutflowCents: 500_000_00n,
        },
      ],
    })

    await expect(
      alreadyImported.useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 500_000_00n }],
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'ALREADY_IMPORTED' })

    const zeroDelta = buildUseCase({
      runs: [
        makeRun({ id: RUN_ORIG, kind: 'ORIGINAL', sequence: 1 }),
        makeRun({
          id: RUN_ADJ,
          kind: 'ADJUSTMENT',
          sequence: 1,
          totals: {
            employeeCount: 40,
            gross: '150000000',
            deductions: '3000000',
            net: '147000000',
          },
        }),
      ],
    })

    await expect(
      zeroDelta.useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 100_000_00n }],
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PAYROLL_ALLOCATION' })
  })

  it('handles negative delta (-200k) with checkBalances: false and recoveryAccountCode', async () => {
    const { useCase, postJournal } = buildUseCase({
      runs: [
        makeRun({ id: RUN_ORIG, kind: 'ORIGINAL', sequence: 1 }),
        makeRun({
          id: RUN_ADJ,
          kind: 'ADJUSTMENT',
          sequence: 1,
          totals: {
            employeeCount: 40,
            gross: '149800000',
            deductions: '3000000',
            net: '146800000',
          },
        }),
      ],
    })

    const result = await useCase.execute({
      payrollRunId: RUN_ADJ,
      cashAccountId: CASH_ID,
      transactionDate: NOW,
      allocations: [{ fundId: FUND_SPP, amountCents: 200_000_00n }],
      recoveryAccountCode: '4109',
      actorId: ACTOR_ID,
    })

    expect(result.deltaNetCents).toBe(-200_000_00n)
    expect(result.postedNetAfterCents).toBe(146_800_000_00n)
    expect(postJournal).toHaveBeenCalledWith(
      expect.objectContaining({
        docPrefix: 'KM',
        checkBalances: false,
        lines: [
          expect.objectContaining({
            accountId: COA_CASH,
            fundId: FUND_SPP,
            debitCents: 200_000_00n,
            creditCents: 0n,
          }),
          expect.objectContaining({
            accountId: COA_4109,
            fundId: FUND_SPP,
            categoryId: CAT_SPP_LAINNYA,
            debitCents: 0n,
            creditCents: 200_000_00n,
          }),
        ],
      }),
    )
  })

  it('throws 400 INVALID_PAYROLL_ALLOCATION when target fund lacks an active matching category for contraAccount', async () => {
    const missingRecoveryCategory = buildUseCase({
      runs: [
        makeRun({ id: RUN_ORIG, kind: 'ORIGINAL', sequence: 1 }),
        makeRun({
          id: RUN_ADJ,
          kind: 'ADJUSTMENT',
          sequence: 1,
          totals: {
            employeeCount: 40,
            gross: '149800000',
            deductions: '3000000',
            net: '146800000',
          },
        }),
      ],
    })

    await expect(
      missingRecoveryCategory.useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_BOS, amountCents: 200_000_00n }],
        recoveryAccountCode: '4109',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PAYROLL_ALLOCATION',
      message: 'Pos BOS belum memiliki kategori aktif untuk akun 4109',
    })
    expect(missingRecoveryCategory.postJournal).not.toHaveBeenCalled()

    const missingExpenseCategory = buildUseCase({
      categoriesByFund: {
        [FUND_SPP]: [CAT_SPP_OTHER_INFLOW],
      },
    })

    await expect(
      missingExpenseCategory.useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 500_000_00n }],
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PAYROLL_ALLOCATION',
      message:
        'Pos SPP & Operasional belum memiliki kategori aktif untuk akun 5101',
    })
    expect(missingExpenseCategory.postJournal).not.toHaveBeenCalled()
  })

  it('propagates 409 INSUFFICIENT_BALANCE from ledger on fund/cash shortfall', async () => {
    const { useCase } = buildUseCase({
      postJournalImpl: () =>
        Promise.reject(
          new ApiConflictException('INSUFFICIENT_BALANCE', 'Short fund'),
        ),
    })

    await expect(
      useCase.execute({
        payrollRunId: RUN_ADJ,
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        allocations: [{ fundId: FUND_SPP, amountCents: 500_000_00n }],
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
  })
})
