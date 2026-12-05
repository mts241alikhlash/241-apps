import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import type { StudentPaymentRecord } from '../entities/payment.entity.js'
import {
  assertPaymentVoidable,
  assertProofAttachablePaymentStatus,
  buildBillPaymentJournalLines,
  buildVoidPaymentBillUpdates,
  validateCreatePayment,
} from './payment.policy.js'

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

function makeBill(overrides?: Partial<StudentBillRecord>): StudentBillRecord {
  return {
    id: 'bill-1',
    billNumber: 'INV-202612-0001',
    payerUserId: 'user-1',
    payerKind: 'APPLICANT',
    payerNameSnapshot: 'Calon Santri',
    payerCodeSnapshot: 'PPDB-2026-0001',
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
    createdBy: 'actor-1',
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'item-gedung',
        billId: 'bill-1',
        payerUserId: 'user-1',
        feeTypeId: 'ft-gedung',
        fundId: 'fund-ppdb',
        categoryId: 'cat-gedung',
        receivableCoaId: 'coa-1202',
        revenueCoaId: 'coa-4102',
        description: 'Biaya Gedung PPDB',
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
        id: 'item-seragam',
        billId: 'bill-1',
        payerUserId: 'user-1',
        feeTypeId: 'ft-seragam',
        fundId: 'fund-ppdb',
        categoryId: 'cat-seragam',
        receivableCoaId: 'coa-1202',
        revenueCoaId: 'coa-4102',
        description: 'Biaya Seragam PPDB',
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
    ...overrides,
  }
}

describe('payment.policy', () => {
  it('validates multi-item partial payment, recalculates PAID vs PARTIAL with waivers, and builds BILL_PAYMENT lines', () => {
    const ppdbBill = makeBill()
    const sppBill = makeBill({
      id: 'bill-2',
      billNumber: 'INV-202612-0002',
      totalAmountCents: 150_000_00n,
      waivedAmountCents: 50_000_00n,
      paidAmountCents: 0n,
      status: 'OPEN',
      items: [
        {
          id: 'item-spp',
          billId: 'bill-2',
          payerUserId: 'user-1',
          feeTypeId: 'ft-spp',
          fundId: 'fund-spp',
          categoryId: 'cat-spp',
          receivableCoaId: 'coa-1201',
          revenueCoaId: 'coa-4101',
          description: 'SPP Bulanan',
          periodYear: 2026,
          periodMonth: 12,
          amountCents: 150_000_00n,
          waivedAmountCents: 50_000_00n,
          writtenOffAmountCents: 0n,
          paidAmountCents: 0n,
          isVoided: false,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    })

    const validated = validateCreatePayment({
      payerUserId: 'user-1',
      cashAccount: ACTIVE_CASH,
      allocations: [
        {
          billId: 'bill-1',
          billItemId: 'item-gedung',
          amountCents: 150_000_00n,
        },
        {
          billId: 'bill-1',
          billItemId: 'item-seragam',
          amountCents: 100_000_00n,
        },
        { billId: 'bill-2', billItemId: 'item-spp', amountCents: 100_000_00n },
      ],
      billsById: new Map([
        [ppdbBill.id, ppdbBill],
        [sppBill.id, sppBill],
      ]),
    })

    expect(validated.totalAmountCents).toBe(350_000_00n)
    expect(validated.billUpdates).toEqual([
      {
        billId: 'bill-1',
        newPaidAmountCents: 250_000_00n,
        newStatus: 'PARTIAL',
        items: [
          { billItemId: 'item-gedung', newPaidAmountCents: 150_000_00n },
          { billItemId: 'item-seragam', newPaidAmountCents: 100_000_00n },
        ],
      },
      {
        billId: 'bill-2',
        newPaidAmountCents: 100_000_00n,
        newStatus: 'PAID',
        items: [{ billItemId: 'item-spp', newPaidAmountCents: 100_000_00n }],
      },
    ])

    const lines = buildBillPaymentJournalLines({
      cashCoaAccountId: ACTIVE_CASH.coaAccountId,
      allocations: validated.resolvedAllocations,
    })
    expect(lines).toEqual([
      {
        accountId: 'coa-1101',
        fundId: 'fund-ppdb',
        categoryId: 'cat-gedung',
        debitCents: 150_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0001 - Biaya Gedung PPDB',
      },
      {
        accountId: 'coa-1202',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 0n,
        creditCents: 150_000_00n,
        memo: 'INV-202612-0001 - Biaya Gedung PPDB',
      },
      {
        accountId: 'coa-1101',
        fundId: 'fund-ppdb',
        categoryId: 'cat-seragam',
        debitCents: 100_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0001 - Biaya Seragam PPDB',
      },
      {
        accountId: 'coa-1202',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 0n,
        creditCents: 100_000_00n,
        memo: 'INV-202612-0001 - Biaya Seragam PPDB',
      },
      {
        accountId: 'coa-1101',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        debitCents: 100_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0002 - SPP Bulanan',
      },
      {
        accountId: 'coa-1201',
        fundId: 'fund-spp',
        categoryId: null,
        debitCents: 0n,
        creditCents: 100_000_00n,
        memo: 'INV-202612-0002 - SPP Bulanan',
      },
    ])
  })

  it('rejects duplicate billItemId, inactive/missing cash account, payer mismatch, voided bill, and OVERPAYMENT_NOT_ALLOWED', () => {
    const bill = makeBill()
    const billsById = new Map([[bill.id, bill]])

    expect(() =>
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: ACTIVE_CASH,
        allocations: [],
        billsById,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: ACTIVE_CASH,
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-gedung',
            amountCents: 100_000_00n,
          },
          {
            billId: 'bill-1',
            billItemId: 'item-gedung',
            amountCents: 50_000_00n,
          },
        ],
        billsById,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: null,
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-gedung',
            amountCents: 100_000_00n,
          },
        ],
        billsById,
      }),
    ).toThrow(NotFoundException)

    expect(() =>
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: { ...ACTIVE_CASH, isActive: false },
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-gedung',
            amountCents: 100_000_00n,
          },
        ],
        billsById,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateCreatePayment({
        payerUserId: 'other-user',
        cashAccount: ACTIVE_CASH,
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-gedung',
            amountCents: 100_000_00n,
          },
        ],
        billsById,
      }),
    ).toThrow(BadRequestException)

    try {
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: ACTIVE_CASH,
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-seragam',
            amountCents: 400_001_00n,
          },
        ],
        billsById,
      })
      expect.unreachable()
    } catch (error) {
      expect(error).toMatchObject({ code: 'OVERPAYMENT_NOT_ALLOWED' })
    }

    try {
      validateCreatePayment({
        payerUserId: 'user-1',
        cashAccount: ACTIVE_CASH,
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-seragam',
            amountCents: 100_000_00n,
          },
        ],
        billsById: new Map([[bill.id, makeBill({ status: 'VOIDED' })]]),
      })
      expect.unreachable()
    } catch (error) {
      expect(error).toMatchObject({ code: 'BILL_ALREADY_VOIDED' })
    }
  })

  it('guards voided payment for proof/void and reverts bill PAID -> PARTIAL -> OPEN cleanly', () => {
    const payment: StudentPaymentRecord = {
      id: 'pay-1',
      receiptNumber: 'KWT-202612-0001',
      paymentDate: NOW,
      payerUserId: 'user-1',
      cashAccountId: 'cash-1',
      paymentMethod: 'CASH',
      totalAmountCents: 100_000_00n,
      proofFileId: null,
      proofFile: null,
      note: null,
      status: 'POSTED',
      voidReason: null,
      receivedBy: 'actor-1',
      journalEntryId: 'j-1',
      createdAt: NOW,
      updatedAt: NOW,
      allocations: [
        {
          id: 'alloc-1',
          paymentId: 'pay-1',
          billId: 'bill-1',
          billItemId: 'item-gedung',
          amountCents: 100_000_00n,
          createdAt: NOW,
        },
      ],
    }

    expect(() => assertProofAttachablePaymentStatus('POSTED')).not.toThrow()
    expect(() => assertPaymentVoidable(payment)).not.toThrow()

    expect(() => assertProofAttachablePaymentStatus('VOIDED')).toThrow(
      expect.objectContaining({ code: 'PAYMENT_ALREADY_VOIDED' }),
    )
    expect(() =>
      assertPaymentVoidable({ ...payment, status: 'VOIDED' }),
    ).toThrow(expect.objectContaining({ code: 'PAYMENT_ALREADY_VOIDED' }))

    const paidBill = makeBill({
      totalAmountCents: 150_000_00n,
      waivedAmountCents: 50_000_00n,
      paidAmountCents: 100_000_00n,
      status: 'PAID',
      items: [
        {
          ...makeBill().items[0],
          amountCents: 150_000_00n,
          waivedAmountCents: 50_000_00n,
          paidAmountCents: 100_000_00n,
        },
      ],
    })

    expect(
      buildVoidPaymentBillUpdates(
        new Map([[paidBill.id, paidBill]]),
        payment.allocations,
      ),
    ).toEqual([
      {
        billId: 'bill-1',
        newPaidAmountCents: 0n,
        newStatus: 'OPEN',
        items: [{ billItemId: 'item-gedung', newPaidAmountCents: 0n }],
      },
    ])

    const twoPaymentBill = makeBill({
      totalAmountCents: 150_000_00n,
      paidAmountCents: 150_000_00n,
      status: 'PAID',
      items: [
        {
          ...makeBill().items[0],
          amountCents: 150_000_00n,
          paidAmountCents: 150_000_00n,
        },
      ],
    })

    expect(
      buildVoidPaymentBillUpdates(
        new Map([[twoPaymentBill.id, twoPaymentBill]]),
        payment.allocations,
      ),
    ).toEqual([
      {
        billId: 'bill-1',
        newPaidAmountCents: 50_000_00n,
        newStatus: 'PARTIAL',
        items: [{ billItemId: 'item-gedung', newPaidAmountCents: 50_000_00n }],
      },
    ])
  })
})
