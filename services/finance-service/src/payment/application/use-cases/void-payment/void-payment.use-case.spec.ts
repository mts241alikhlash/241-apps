import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { VoidPaymentUseCase } from './void-payment.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const POSTED_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: 'user-1',
  cashAccountId: 'cash-1',
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  proofFileId: null,
  proofFile: null,
  note: null,
  status: 'POSTED',
  voidReason: null,
  receivedBy: ACTOR_ID,
  journalEntryId: 'j-pay-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [
    {
      id: 'alloc-2',
      paymentId: 'pay-1',
      billId: 'bill-b',
      billItemId: 'item-b',
      amountCents: 50_000_00n,
      createdAt: NOW,
    },
    {
      id: 'alloc-1',
      paymentId: 'pay-1',
      billId: 'bill-a',
      billItemId: 'item-a',
      amountCents: 100_000_00n,
      createdAt: NOW,
    },
  ],
}

function makePaidBill(
  id: string,
  itemId: string,
  paid: bigint,
): StudentBillRecord {
  return {
    id,
    billNumber: `INV-${id}`,
    payerUserId: 'user-1',
    payerKind: 'STUDENT',
    payerNameSnapshot: 'Ahmad',
    payerCodeSnapshot: '241001',
    admissionApplicationId: null,
    studentId: 'st-1',
    academicYearId: 'ay-1',
    semesterId: null,
    periodYear: 2026,
    periodMonth: 12,
    issueDate: NOW,
    dueDate: null,
    isOpeningBalance: false,
    feePackageId: null,
    totalAmountCents: paid,
    waivedAmountCents: 0n,
    writtenOffAmountCents: 0n,
    paidAmountCents: paid,
    status: 'PAID',
    maxInstallmentSemesters: null,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'j-issue-1',
    createdBy: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: itemId,
        billId: id,
        payerUserId: 'user-1',
        feeTypeId: 'ft-1',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        receivableCoaId: 'coa-1201',
        revenueCoaId: 'coa-4101',
        description: 'SPP',
        periodYear: 2026,
        periodMonth: 12,
        amountCents: paid,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: paid,
        isVoided: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    adjustments: [],
  }
}

function createHarness(payment: StudentPaymentRecord | null = POSTED_PAYMENT) {
  const callOrder: string[] = []
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn(),
    reverseJournal: vi.fn(() => {
      callOrder.push('reverseJournal')
      return Promise.resolve({
        id: 'j-rev',
        entryNumber: 'JU-202612-0005',
        entryDate: NOW,
        description: 'Void',
        sourceType: 'REVERSAL' as const,
        sourceId: 'pay-1',
        sourceRef: null,
        status: 'POSTED' as const,
        reversesEntryId: 'j-pay-1',
        reversedByEntryId: null,
        createdBy: ACTOR_ID,
        createdAt: NOW,
        lines: [],
      })
    }),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const billA = makePaidBill('bill-a', 'item-a', 100_000_00n)
  const billB = makePaidBill('bill-b', 'item-b', 100_000_00n)
  billB.items[0].amountCents = 100_000_00n

  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn((ids: readonly string[]) => {
      callOrder.push(`findByIdsForUpdate:${ids.join(',')}`)
      return Promise.resolve([billA, billB].filter((b) => ids.includes(b.id)))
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

  const payments: IPaymentRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(() => {
      callOrder.push('payments.findByIdForUpdate')
      return Promise.resolve(payment)
    }),
    create: vi.fn(),
    markVoided: vi.fn(({ voidReason }) => {
      callOrder.push('payments.markVoided')
      return Promise.resolve({
        ...(payment ?? POSTED_PAYMENT),
        status: 'VOIDED' as const,
        voidReason,
      })
    }),
    attachProofFile: vi.fn(),
    findActiveDepositForPayment: vi.fn().mockResolvedValue(null),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new VoidPaymentUseCase(ledger, payments, bills, auditLog)
  return { useCase, callOrder, ledger, bills, payments, auditLog }
}

describe('VoidPaymentUseCase', () => {
  it('locks payment then sorted bills BEFORE reverseJournal(checkBalances: true), restores bills, marks VOIDED, and logs audit', async () => {
    const { useCase, callOrder, ledger, bills, auditLog } = createHarness()

    const voided = await useCase.execute({
      id: 'pay-1',
      voidReason: '  Salah nominal  ',
      reversalDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(voided.status).toBe('VOIDED')
    expect(voided.voidReason).toBe('Salah nominal')
    expect(callOrder).toEqual([
      'payments.findByIdForUpdate',
      'findByIdsForUpdate:bill-a,bill-b',
      'reverseJournal',
      'applyPaidAmounts',
      'payments.markVoided',
    ])
    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: 'j-pay-1',
      reversedBy: ACTOR_ID,
      reversalDate: NOW,
      description: 'Salah nominal',
      checkBalances: true,
      tx: expect.anything(),
    })
    expect(bills.applyPaidAmounts).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          billId: 'bill-a',
          newPaidAmountCents: 0n,
          newStatus: 'OPEN',
        }),
        expect.objectContaining({
          billId: 'bill-b',
          newPaidAmountCents: 50_000_00n,
          newStatus: 'PARTIAL',
        }),
      ]),
      expect.anything(),
    )
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-payments.void' }),
    )
  })

  it('rejects blank reason (400), missing payment (404), and already VOIDED payment (409)', async () => {
    const base = createHarness()
    await expect(
      base.useCase.execute({
        id: 'pay-1',
        voidReason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    const missing = createHarness(null)
    await expect(
      missing.useCase.execute({
        id: 'missing',
        voidReason: 'Cancel',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const alreadyVoided = createHarness({ ...POSTED_PAYMENT, status: 'VOIDED' })
    await expect(
      alreadyVoided.useCase.execute({
        id: 'pay-1',
        voidReason: 'Cancel',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'PAYMENT_ALREADY_VOIDED' })
  })

  it('rejects voiding a cash payment attached to a SUBMITTED or RECEIVED deposit with 409', async () => {
    const submitted = createHarness()
    vi.mocked(
      submitted.payments.findActiveDepositForPayment,
    ).mockResolvedValueOnce({
      depositNumber: 'STR-202612-0001',
      status: 'SUBMITTED',
    })
    await expect(
      submitted.useCase.execute({
        id: 'pay-1',
        voidReason: 'Salah',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
    expect(submitted.ledger.reverseJournal).not.toHaveBeenCalled()

    const received = createHarness()
    vi.mocked(
      received.payments.findActiveDepositForPayment,
    ).mockResolvedValueOnce({
      depositNumber: 'STR-202612-0002',
      status: 'RECEIVED',
    })
    await expect(
      received.useCase.execute({
        id: 'pay-1',
        voidReason: 'Salah',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })
})
