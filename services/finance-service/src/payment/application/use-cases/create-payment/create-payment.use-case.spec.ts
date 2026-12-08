import { Logger, ServiceUnavailableException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type {
  CreatePaymentRepoInput,
  IPaymentRepository,
} from '../../../domain/repositories/payment.repository.js'
import { CreatePaymentUseCase } from './create-payment.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const ACTIVE_CASH: CashAccount = {
  id: 'cash-1',
  code: 'KAS_TUNAI',
  name: 'Kas Tunai Bendahara',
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

function makeBill(id: string): StudentBillRecord {
  return {
    id,
    billNumber: `INV-${id}`,
    payerUserId: 'user-1',
    payerKind: 'APPLICANT',
    payerNameSnapshot: 'Calon Santri',
    payerCodeSnapshot: 'PPDB-001',
    admissionApplicationId: 'app-1',
    studentId: null,
    academicYearId: 'ay-1',
    semesterId: null,
    periodYear: null,
    periodMonth: null,
    issueDate: NOW,
    dueDate: null,
    isOpeningBalance: false,
    feePackageId: 'pkg-1',
    totalAmountCents: 1_300_000_00n,
    waivedAmountCents: 0n,
    writtenOffAmountCents: 0n,
    paidAmountCents: 0n,
    status: 'OPEN',
    maxInstallmentSemesters: 4,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'j-issue-1',
    createdBy: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: `item-gedung-${id}`,
        billId: id,
        payerUserId: 'user-1',
        feeTypeId: 'ft-1',
        fundId: 'fund-ppdb',
        categoryId: 'cat-gedung',
        receivableCoaId: 'coa-1202',
        revenueCoaId: 'coa-4102',
        description: 'Gedung',
        periodYear: null,
        periodMonth: null,
        amountCents: 900_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
        isVoided: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: `item-seragam-${id}`,
        billId: id,
        payerUserId: 'user-1',
        feeTypeId: 'ft-2',
        fundId: 'fund-ppdb',
        categoryId: 'cat-seragam',
        receivableCoaId: 'coa-1202',
        revenueCoaId: 'coa-4102',
        description: 'Seragam',
        periodYear: null,
        periodMonth: null,
        amountCents: 400_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
        isVoided: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    adjustments: [],
  }
}

function createHarness() {
  const callOrder: string[] = []
  const postedJournals: PostJournalInput[] = []
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput) => {
      callOrder.push('postJournal')
      postedJournals.push(input)
      return Promise.resolve({
        id: 'j-pay-1',
        entryNumber: 'KWT-202612-0001',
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

  const billA = makeBill('bill-a')
  const billB = makeBill('bill-b')
  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn((ids: readonly string[]) => {
      callOrder.push(`findByIdsForUpdate:${ids.join(',')}`)
      const map = new Map([
        [billA.id, billA],
        [billB.id, billB],
      ])
      return Promise.resolve(
        ids
          .map((id) => map.get(id))
          .filter((b): b is StudentBillRecord => Boolean(b)),
      )
    }),
    acquireMonthlyLock: vi.fn(),
    findMonthlyBilledPayerUserIds: vi.fn(),
    createBill: vi.fn(),
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(() => {
      callOrder.push('applyPaidAmounts')
      return Promise.resolve([])
    }),
    markVoided: vi.fn(),
  }

  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(ACTIVE_CASH),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const payments: IPaymentRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(),
    create: vi.fn(
      (input: CreatePaymentRepoInput): Promise<StudentPaymentRecord> => {
        callOrder.push('payments.create')
        return Promise.resolve({
          id: input.id,
          receiptNumber: input.receiptNumber,
          paymentDate: input.paymentDate,
          payerUserId: input.payerUserId,
          cashAccountId: input.cashAccountId,
          paymentMethod: input.paymentMethod,
          totalAmountCents: input.totalAmountCents,
          proofFileId: null,
          proofFile: null,
          note: input.note,
          status: 'POSTED',
          voidReason: null,
          receivedBy: input.receivedBy,
          journalEntryId: input.journalEntryId,
          createdAt: NOW,
          updatedAt: NOW,
          allocations: input.allocations.map((a) => ({
            ...a,
            paymentId: input.id,
            createdAt: NOW,
          })),
        })
      },
    ),
    markVoided: vi.fn(),
    attachProofFile: vi.fn(),
    findActiveDepositForPayment: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new CreatePaymentUseCase(
    ledger,
    payments,
    bills,
    cashAccounts,
    auditLog,
  )

  return { useCase, callOrder, postedJournals, bills, payments, auditLog }
}

describe('CreatePaymentUseCase', () => {
  it('locks bills sorted ascending BEFORE postJournal, posts BILL_PAYMENT with KWT prefix and checkBalances: false, updates bills, and audits', async () => {
    const { useCase, callOrder, postedJournals, bills, auditLog } =
      createHarness()

    const created = await useCase.execute({
      payerUserId: 'user-1',
      paymentDate: NOW,
      cashAccountId: 'cash-1',
      paymentMethod: 'TRANSFER',
      allocations: [
        {
          billId: 'bill-b',
          billItemId: 'item-gedung-bill-b',
          amountCents: 150_000_00n,
        },
        {
          billId: 'bill-a',
          billItemId: 'item-seragam-bill-a',
          amountCents: 100_000_00n,
        },
      ],
      note: '  Cicilan 1  ',
      actorId: ACTOR_ID,
    })

    expect(created.receiptNumber).toBe('KWT-202612-0001')
    expect(created.totalAmountCents).toBe(250_000_00n)
    expect(created.note).toBe('Cicilan 1')
    expect(callOrder).toEqual([
      'findByIdsForUpdate:bill-a,bill-b',
      'postJournal',
      'applyPaidAmounts',
      'payments.create',
    ])
    expect(postedJournals[0]).toMatchObject({
      docPrefix: 'KWT',
      sourceType: 'BILL_PAYMENT',
      checkBalances: false,
    })
    expect(bills.applyPaidAmounts).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ billId: 'bill-b', newStatus: 'PARTIAL' }),
        expect.objectContaining({ billId: 'bill-a', newStatus: 'PARTIAL' }),
      ]),
      expect.anything(),
    )
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-payments.create',
        resource: 'finance-payments',
      }),
    )
  })

  it('rejects duplicate billItemId before opening transaction and logs error without failing when audit fails', async () => {
    const { useCase, bills, auditLog } = createHarness()

    await expect(
      useCase.execute({
        payerUserId: 'user-1',
        paymentDate: NOW,
        cashAccountId: 'cash-1',
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: 'bill-a',
            billItemId: 'item-gedung-bill-a',
            amountCents: 50_000_00n,
          },
          {
            billId: 'bill-a',
            billItemId: 'item-gedung-bill-a',
            amountCents: 50_000_00n,
          },
        ],
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow()
    expect(bills.findByIdsForUpdate).not.toHaveBeenCalled()

    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('audit down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)
    try {
      const res = await useCase.execute({
        payerUserId: 'user-1',
        paymentDate: NOW,
        cashAccountId: 'cash-1',
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: 'bill-a',
            billItemId: 'item-gedung-bill-a',
            amountCents: 50_000_00n,
          },
        ],
        actorId: ACTOR_ID,
      })
      expect(res.receiptNumber).toBe('KWT-202612-0001')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
