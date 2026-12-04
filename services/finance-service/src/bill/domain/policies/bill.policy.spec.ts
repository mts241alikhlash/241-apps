import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { StudentFeeConcessionRecord } from '../../../fee-config/domain/entities/fee-config.entity.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { StudentBillRecord } from '../entities/bill.entity.js'
import {
  assertBillAdjustable,
  assertBillVoidable,
  buildBillAdjustmentJournalLines,
  buildBillIssueJournalLines,
  computeBillItemRemainingCents,
  computeBillRemainingCents,
  computeBillStatus,
  selectActiveConcessionForDate,
} from './bill.policy.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SPP_FUND: Fund = {
  id: 'fund-spp',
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

const PPDB_FUND: Fund = {
  id: 'fund-ppdb',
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

const SAMPLE_BILL: StudentBillRecord = {
  id: 'bill-1',
  billNumber: 'INV-202612-0001',
  payerUserId: 'user-1',
  payerKind: 'STUDENT',
  payerNameSnapshot: 'Ahmad',
  payerCodeSnapshot: '2026001',
  admissionApplicationId: null,
  studentId: 'student-1',
  academicYearId: 'ay-1',
  semesterId: 'sem-1',
  periodYear: 2026,
  periodMonth: 12,
  issueDate: NOW,
  dueDate: null,
  isOpeningBalance: false,
  feePackageId: null,
  totalAmountCents: 150_000_00n,
  waivedAmountCents: 0n,
  writtenOffAmountCents: 0n,
  paidAmountCents: 0n,
  status: 'OPEN',
  maxInstallmentSemesters: null,
  note: null,
  voidReason: null,
  issueJournalEntryId: 'j-issue-1',
  createdBy: 'actor-1',
  createdAt: NOW,
  updatedAt: NOW,
  items: [
    {
      id: 'item-1',
      billId: 'bill-1',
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

describe('bill.policy', () => {
  it('selects active concession matching user, feeType, and inclusive issueDate range', () => {
    const concessions: StudentFeeConcessionRecord[] = [
      {
        id: 'c-inactive',
        userId: 'u-1',
        feeTypeId: 'ft-1',
        discountType: 'PERCENTAGE',
        discountValueCents: 100_00n,
        effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
        effectiveTo: null,
        reason: 'Inactive',
        isActive: false,
        approvedBy: 'treasurer',
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 'c-expired',
        userId: 'u-1',
        feeTypeId: 'ft-1',
        discountType: 'PERCENTAGE',
        discountValueCents: 100_00n,
        effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
        effectiveTo: new Date('2026-11-30T00:00:00.000Z'),
        reason: 'Expired',
        isActive: true,
        approvedBy: 'treasurer',
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 'c-active',
        userId: 'u-1',
        feeTypeId: 'ft-1',
        discountType: 'PERCENTAGE',
        discountValueCents: 50_00n,
        effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
        effectiveTo: new Date('2026-12-31T00:00:00.000Z'),
        reason: 'Active',
        isActive: true,
        approvedBy: 'treasurer',
        createdAt: NOW,
        updatedAt: NOW,
      },
    ]

    expect(
      selectActiveConcessionForDate(
        concessions,
        'u-1',
        'ft-1',
        new Date('2026-12-01T00:00:00.000Z'),
      )?.id,
    ).toBe('c-active')
    expect(
      selectActiveConcessionForDate(
        concessions,
        'u-1',
        'ft-1',
        new Date('2026-12-31T00:00:00.000Z'),
      )?.id,
    ).toBe('c-active')
    expect(
      selectActiveConcessionForDate(
        concessions,
        'u-1',
        'ft-1',
        new Date('2027-01-01T00:00:00.000Z'),
      ),
    ).toBeNull()
  })

  it('computes bill status and remaining amounts across OPEN, PARTIAL, PAID, WAIVED, WRITTEN_OFF, VOIDED', () => {
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe('OPEN')
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 50_000_00n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe('OPEN')
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 50_000_00n,
      }),
    ).toBe('PARTIAL')
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 50_000_00n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 100_000_00n,
      }),
    ).toBe('PAID')
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 150_000_00n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe('WAIVED')
    expect(
      computeBillStatus({
        status: 'OPEN',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 150_000_00n,
        paidAmountCents: 0n,
      }),
    ).toBe('WRITTEN_OFF')
    expect(
      computeBillStatus({
        status: 'VOIDED',
        totalAmountCents: 150_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe('VOIDED')
    expect(
      computeBillItemRemainingCents({
        amountCents: 900_000_00n,
        waivedAmountCents: 100_000_00n,
        writtenOffAmountCents: 50_000_00n,
        paidAmountCents: 250_000_00n,
      }),
    ).toBe(500_000_00n)
    expect(
      computeBillItemRemainingCents({
        isVoided: true,
        amountCents: 900_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe(0n)
    expect(
      computeBillRemainingCents({
        totalAmountCents: 1_500_000_00n,
        waivedAmountCents: 200_000_00n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 300_000_00n,
      }),
    ).toBe(1_000_000_00n)
    expect(
      computeBillRemainingCents({
        status: 'VOIDED',
        totalAmountCents: 1_500_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
      }),
    ).toBe(0n)
  })

  it('builds BILL_ISSUE lines debiting receivable and crediting revenue with fundId + categoryId', () => {
    const fundsById = new Map<string, Fund>([
      [SPP_FUND.id, SPP_FUND],
      [PPDB_FUND.id, PPDB_FUND],
    ])
    const lines = buildBillIssueJournalLines({
      billNumber: 'INV-202612-0001',
      payerNameSnapshot: 'Ahmad',
      isOpeningBalance: false,
      items: [
        {
          receivableCoaId: 'coa-1202',
          revenueCoaId: 'coa-4102',
          fundId: 'fund-ppdb',
          categoryId: 'cat-gedung',
          description: 'Biaya Gedung PPDB',
          amountCents: 900_000_00n,
        },
        {
          receivableCoaId: 'coa-1202',
          revenueCoaId: 'coa-4102',
          fundId: 'fund-ppdb',
          categoryId: 'cat-seragam',
          description: 'Biaya Seragam PPDB',
          amountCents: 400_000_00n,
        },
      ],
      fundsById,
      netAssetAccountIds: { unrestrictedId: null, restrictedId: null },
    })

    expect(lines).toEqual([
      {
        accountId: 'coa-1202',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 900_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0001 - Biaya Gedung PPDB',
      },
      {
        accountId: 'coa-4102',
        fundId: 'fund-ppdb',
        categoryId: 'cat-gedung',
        debitCents: 0n,
        creditCents: 900_000_00n,
        memo: 'Ahmad - Biaya Gedung PPDB',
      },
      {
        accountId: 'coa-1202',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 400_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0001 - Biaya Seragam PPDB',
      },
      {
        accountId: 'coa-4102',
        fundId: 'fund-ppdb',
        categoryId: 'cat-seragam',
        debitCents: 0n,
        creditCents: 400_000_00n,
        memo: 'Ahmad - Biaya Seragam PPDB',
      },
    ])
  })

  it('builds OPENING_BALANCE lines crediting 3101 for UNRESTRICTED and 3201 for RESTRICTED funds without touching revenue', () => {
    const fundsById = new Map<string, Fund>([
      [SPP_FUND.id, SPP_FUND],
      [PPDB_FUND.id, PPDB_FUND],
    ])
    const lines = buildBillIssueJournalLines({
      billNumber: 'INV-202612-0002',
      payerNameSnapshot: 'Ahmad',
      isOpeningBalance: true,
      items: [
        {
          receivableCoaId: 'coa-1201',
          revenueCoaId: 'coa-4101',
          fundId: 'fund-spp',
          categoryId: 'cat-spp',
          description: 'Saldo Awal SPP',
          amountCents: 300_000_00n,
        },
        {
          receivableCoaId: 'coa-1202',
          revenueCoaId: 'coa-4102',
          fundId: 'fund-ppdb',
          categoryId: 'cat-gedung',
          description: 'Saldo Awal Gedung',
          amountCents: 500_000_00n,
        },
      ],
      fundsById,
      netAssetAccountIds: {
        unrestrictedId: 'coa-3101',
        restrictedId: 'coa-3201',
      },
    })

    expect(lines).toEqual([
      {
        accountId: 'coa-1201',
        fundId: 'fund-spp',
        categoryId: null,
        debitCents: 300_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0002 - Saldo Awal SPP',
      },
      {
        accountId: 'coa-3101',
        fundId: 'fund-spp',
        categoryId: null,
        debitCents: 0n,
        creditCents: 300_000_00n,
        memo: 'Ahmad - Saldo Awal SPP',
      },
      {
        accountId: 'coa-1202',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 500_000_00n,
        creditCents: 0n,
        memo: 'INV-202612-0002 - Saldo Awal Gedung',
      },
      {
        accountId: 'coa-3201',
        fundId: 'fund-ppdb',
        categoryId: null,
        debitCents: 0n,
        creditCents: 500_000_00n,
        memo: 'Ahmad - Saldo Awal Gedung',
      },
    ])
    expect(
      lines.some(
        (l) => l.accountId === 'coa-4101' || l.accountId === 'coa-4102',
      ),
    ).toBe(false)
  })

  it('builds adjustment journal lines and enforces adjust/void guards', () => {
    const waiverLines = buildBillAdjustmentJournalLines({
      billNumber: 'INV-202612-0001',
      kind: 'WAIVER',
      adjustmentCoaId: 'coa-4901',
      receivableCoaId: 'coa-1201',
      fundId: 'fund-spp',
      categoryId: 'cat-spp',
      amountCents: 50_000_00n,
      reason: 'Beasiswa',
    })
    expect(waiverLines).toEqual([
      {
        accountId: 'coa-4901',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        debitCents: 50_000_00n,
        creditCents: 0n,
        memo: 'Beasiswa',
      },
      {
        accountId: 'coa-1201',
        fundId: 'fund-spp',
        categoryId: null,
        debitCents: 0n,
        creditCents: 50_000_00n,
        memo: 'INV-202612-0001',
      },
    ])

    expect(() =>
      assertBillAdjustable(SAMPLE_BILL, 'missing-item', 10_000_00n),
    ).toThrow(NotFoundException)
    expect(() => assertBillAdjustable(SAMPLE_BILL, 'item-1', 0n)).toThrow(
      BadRequestException,
    )
    expect(() =>
      assertBillAdjustable(SAMPLE_BILL, 'item-1', 200_000_00n),
    ).toThrow(ConflictException)
    expect(() =>
      assertBillAdjustable(
        { ...SAMPLE_BILL, status: 'VOIDED' },
        'item-1',
        10_000_00n,
      ),
    ).toThrow(ConflictException)

    expect(() => assertBillVoidable(SAMPLE_BILL)).not.toThrow()
    expect(() =>
      assertBillVoidable({ ...SAMPLE_BILL, paidAmountCents: 50_000_00n }),
    ).toThrow(ConflictException)
    expect(() =>
      assertBillVoidable({ ...SAMPLE_BILL, status: 'VOIDED' }),
    ).toThrow(ConflictException)
  })
})
