import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../../core/filters/api-exception.js'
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
  AdmissionPaymentRef,
  IAdmissionPaymentsPort,
} from '../../../../platform/admission-payments/admission-payments.port.js'
import { IntegrationReferenceService } from '../../services/integration-reference.service.js'
import { PostAdmissionPaymentsUseCase } from './post-admission-payments.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111101'
const CASH_ID = '22222222-2222-4222-8222-222222222201'
const COA_CASH = '33333333-3333-4333-8333-333333331101'
const COA_4102 = '33333333-3333-4333-8333-333333334102'
const FUND_PPDB = '44444444-4444-4444-8444-444444444401'
const CAT_PPDB = '55555555-5555-4555-8555-555555555501'
const PAYMENT_1 = '66666666-6666-4666-8666-666666666601'
const PAYMENT_ZERO = '66666666-6666-4666-8666-666666666602'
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

const PPDB_FUND: Fund = {
  id: FUND_PPDB,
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
}

const PPDB_CAT: TransactionCategory = {
  id: CAT_PPDB,
  fundId: FUND_PPDB,
  code: 'PENDAFTARAN_PPDB',
  name: 'Pendaftaran PPDB',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: COA_4102,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function buildUseCase(options?: {
  payments?: AdmissionPaymentRef[]
  postJournalImpl?: (input: PostJournalInput) => Promise<PostedJournal>
}) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postJournal = vi.fn(
    options?.postJournalImpl ??
      ((input: PostJournalInput): Promise<PostedJournal> =>
        Promise.resolve({
          id: '77777777-7777-4777-8777-777777777701',
          entryNumber: 'KM-202612-0001',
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

  const admissionPayments: IAdmissionPaymentsPort = {
    listPayments: vi.fn().mockResolvedValue(
      options?.payments ?? [
        {
          paymentId: PAYMENT_1,
          applicationId: '99999999-9999-4999-8999-999999999901',
          registrationNumber: 'PPDB-2026-001',
          applicantName: 'Calon Santri',
          waveName: 'Gelombang 1',
          amount: 200000,
          status: 'VERIFIED',
          transferDate: '2026-12-01T00:00:00.000Z',
          verifiedAt: '2026-12-02T00:00:00.000Z',
          bankAccount: null,
        },
        {
          paymentId: PAYMENT_ZERO,
          applicationId: '99999999-9999-4999-8999-999999999902',
          registrationNumber: 'PPDB-2026-002',
          applicantName: 'Gelombang Gratis',
          waveName: 'Gelombang Gratis',
          amount: 0,
          status: 'VERIFIED',
          transferDate: null,
          verifiedAt: '2026-12-02T00:00:00.000Z',
          bankAccount: null,
        },
      ],
    ),
  }

  const cashAccounts = {
    findById: vi.fn().mockResolvedValue(CASH_ACCOUNT),
  } as unknown as ICashAccountRepository
  const funds = {
    findByCode: vi.fn().mockResolvedValue(PPDB_FUND),
  } as unknown as IFundRepository
  const categories = {
    findAllByFund: vi.fn().mockResolvedValue([PPDB_CAT]),
  } as unknown as ITransactionCategoryRepository
  const accounts = {} as unknown as IAccountRepository
  const auditLog = {
    create: vi.fn().mockResolvedValue(undefined),
  } as unknown as IAuditLogPort

  const refs = new IntegrationReferenceService(
    cashAccounts,
    funds,
    categories,
    accounts,
  )
  const useCase = new PostAdmissionPaymentsUseCase(
    admissionPayments,
    ledger,
    refs,
    auditLog,
  )
  return {
    useCase,
    postJournal,
    auditLog,
    admissionPayments,
    categories,
    tx,
  }
}

describe('PostAdmissionPaymentsUseCase', () => {
  it('posts ADMISSION_IMPORT journal entry, forwards tx to category lookup, filters UNPAID upstream, and writes audit log', async () => {
    const {
      useCase,
      postJournal,
      auditLog,
      admissionPayments,
      categories,
      tx,
    } = buildUseCase()

    const result = await useCase.execute({
      paymentIds: [PAYMENT_1],
      cashAccountId: CASH_ID,
      transactionDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(result.importedCount).toBe(1)
    expect(result.totalAmountCents).toBe(200_000_00n)
    expect(admissionPayments.listPayments).toHaveBeenCalledWith({
      statuses: ['VERIFIED', 'PENDING', 'REJECTED'],
      limit: 1000,
    })
    expect(categories.findAllByFund).toHaveBeenCalledWith(
      FUND_PPDB,
      { direction: 'INFLOW', isActive: true },
      tx,
    )
    expect(postJournal).toHaveBeenCalledWith(
      expect.objectContaining({
        docPrefix: 'KM',
        sourceType: 'ADMISSION_IMPORT',
        sourceId: PAYMENT_1,
        sourceRef: `ADMISSION_PAYMENT:${PAYMENT_1}`,
        checkBalances: false,
      }),
    )
    expect(auditLog.create).toHaveBeenCalledTimes(1)
  })

  it('rejects zero-amount payment with 400 INVALID_ADMISSION_PAYMENT', async () => {
    const { useCase, postJournal } = buildUseCase()

    await expect(
      useCase.execute({
        paymentIds: [PAYMENT_ZERO],
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        actorId: ACTOR_ID,
      }),
    ).rejects.toBeInstanceOf(ApiBadRequestException)
    expect(postJournal).not.toHaveBeenCalled()
  })

  it('maps ledger DUPLICATE_SOURCE_REF to 409 ALREADY_IMPORTED', async () => {
    const { useCase } = buildUseCase({
      postJournalImpl: () =>
        Promise.reject(new ApiConflictException('DUPLICATE_SOURCE_REF', 'dup')),
    })

    await expect(
      useCase.execute({
        paymentIds: [PAYMENT_1],
        cashAccountId: CASH_ID,
        transactionDate: NOW,
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'ALREADY_IMPORTED' })
  })
})
