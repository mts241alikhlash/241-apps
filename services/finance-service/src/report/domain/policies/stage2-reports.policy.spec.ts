import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import type { StudentPaymentRecord } from '../../../payment/domain/entities/payment.entity.js'
import type { StudentSavingsTransactionRecord } from '../../../savings/domain/entities/savings.entity.js'
import type { SavingsAccountTotalsRecord } from '../../../savings/domain/repositories/savings-read.port.js'
import {
  buildArrearsReport,
  buildSavingsCardReport,
  buildSavingsRecapReport,
  buildStudentBillsReport,
} from './stage2-reports.policy.js'

const TODAY_WIB = new Date('2026-12-10T00:00:00.000Z')
const YESTERDAY_WIB = new Date('2026-12-09T00:00:00.000Z')
const STUDENT_USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const APPLICANT_USER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'

function makeBill(overrides: Partial<StudentBillRecord>): StudentBillRecord {
  return {
    id: 'bill-1',
    billNumber: 'INV-202612-0001',
    payerUserId: STUDENT_USER,
    payerKind: 'STUDENT',
    payerNameSnapshot: 'Snapshot Name',
    payerCodeSnapshot: 'SNAP-01',
    admissionApplicationId: null,
    studentId: 'stu-1',
    academicYearId: 'ay-1',
    semesterId: null,
    periodYear: 2026,
    periodMonth: 12,
    issueDate: new Date('2026-12-01T00:00:00.000Z'),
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
    issueJournalEntryId: 'je-1',
    createdBy: 'actor-1',
    createdAt: TODAY_WIB,
    updatedAt: TODAY_WIB,
    items: [
      {
        id: 'item-1',
        billId: 'bill-1',
        payerUserId: STUDENT_USER,
        feeTypeId: 'ft-1',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        receivableCoaId: 'coa-1201',
        revenueCoaId: 'coa-4101',
        description: 'SPP Desember',
        periodYear: 2026,
        periodMonth: 12,
        amountCents: 150_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 0n,
        isVoided: false,
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
      },
    ],
    adjustments: [],
    ...overrides,
  }
}

describe('stage2-reports.policy', () => {
  it('splits PPDB null dueDate (runningInstallmentRemaining) vs yesterday dueDate (overdueAmount) and resolves batch directory labels', () => {
    const ppdbBill = makeBill({
      id: 'bill-ppdb',
      billNumber: 'INV-202612-0001',
      payerUserId: APPLICANT_USER,
      payerKind: 'APPLICANT',
      payerNameSnapshot: 'Calon Snapshot',
      payerCodeSnapshot: 'PPDB-OLD',
      dueDate: null,
      totalAmountCents: 1_500_000_00n,
      paidAmountCents: 300_000_00n,
      status: 'PARTIAL',
      items: [
        {
          id: 'item-ppdb-1',
          billId: 'bill-ppdb',
          payerUserId: APPLICANT_USER,
          feeTypeId: 'ft-ppdb',
          fundId: 'fund-ppdb',
          categoryId: 'cat-ppdb',
          receivableCoaId: 'coa-1202',
          revenueCoaId: 'coa-4102',
          description: 'Gedung PPDB',
          periodYear: null,
          periodMonth: null,
          amountCents: 1_500_000_00n,
          waivedAmountCents: 0n,
          writtenOffAmountCents: 0n,
          paidAmountCents: 300_000_00n,
          isVoided: false,
          createdAt: TODAY_WIB,
          updatedAt: TODAY_WIB,
        },
      ],
    })

    const sppOverdue = makeBill({
      id: 'bill-spp-old',
      billNumber: 'INV-202612-0002',
      payerUserId: STUDENT_USER,
      payerKind: 'STUDENT',
      dueDate: YESTERDAY_WIB,
      totalAmountCents: 150_000_00n,
    })

    const sppDueToday = makeBill({
      id: 'bill-spp-today',
      billNumber: 'INV-202612-0003',
      payerUserId: STUDENT_USER,
      payerKind: 'STUDENT',
      dueDate: TODAY_WIB,
      totalAmountCents: 200_000_00n,
      items: [
        {
          id: 'item-today',
          billId: 'bill-spp-today',
          payerUserId: STUDENT_USER,
          feeTypeId: 'ft-1',
          fundId: 'fund-spp',
          categoryId: 'cat-spp',
          receivableCoaId: 'coa-1201',
          revenueCoaId: 'coa-4101',
          description: 'SPP Hari Ini',
          periodYear: 2026,
          periodMonth: 12,
          amountCents: 200_000_00n,
          waivedAmountCents: 0n,
          writtenOffAmountCents: 0n,
          paidAmountCents: 0n,
          isVoided: false,
          createdAt: TODAY_WIB,
          updatedAt: TODAY_WIB,
        },
      ],
    })

    const voidedBill = makeBill({
      id: 'bill-voided',
      payerUserId: STUDENT_USER,
      status: 'VOIDED',
      totalAmountCents: 500_000_00n,
    })

    const waivedBill = makeBill({
      id: 'bill-waived',
      payerUserId: STUDENT_USER,
      status: 'WAIVED',
      totalAmountCents: 150_000_00n,
      waivedAmountCents: 150_000_00n,
      items: [],
    })

    const report = buildArrearsReport({
      asOfDate: TODAY_WIB,
      bills: [ppdbBill, sppOverdue, sppDueToday, voidedBill, waivedBill],
      directory: new Map([
        [
          STUDENT_USER,
          {
            userId: STUDENT_USER,
            payerKind: 'STUDENT',
            name: 'Santri Pertama',
            nis: '241001',
            registrationNumber: null,
            payerCode: '241001',
            gradeName: 'Kelas 7A',
            waveName: null,
            studentId: 'stu-1',
            admissionApplicationId: null,
            studentStatus: 'ACTIVE',
          },
        ],
        [
          APPLICANT_USER,
          {
            userId: APPLICANT_USER,
            payerKind: 'APPLICANT',
            name: 'Calon Santri PPDB',
            nis: null,
            registrationNumber: 'PPDB-2026-0042',
            payerCode: 'PPDB-2026-0042',
            gradeName: null,
            waveName: 'Gelombang 1',
            studentId: null,
            admissionApplicationId: 'app-1',
            studentStatus: null,
          },
        ],
      ]),
    })

    expect(report.items).toHaveLength(2)
    const applicantRow = report.items.find(
      (r) => r.payerUserId === APPLICANT_USER,
    )!
    expect(applicantRow.payerName).toBe('Calon Santri PPDB')
    expect(applicantRow.registrationNumber).toBe('PPDB-2026-0042')
    expect(applicantRow.runningInstallmentRemainingCents).toBe(1_200_000_00n)
    expect(applicantRow.overdueAmountCents).toBe(0n)
    expect(applicantRow.totalRemainingCents).toBe(1_200_000_00n)
    expect(applicantRow.openBillCount).toBe(1)

    const studentRow = report.items.find((r) => r.payerUserId === STUDENT_USER)!
    expect(studentRow.payerName).toBe('Santri Pertama')
    expect(studentRow.nis).toBe('241001')
    expect(studentRow.gradeName).toBe('Kelas 7A')
    expect(studentRow.overdueAmountCents).toBe(150_000_00n)
    expect(studentRow.runningInstallmentRemainingCents).toBe(200_000_00n)
    expect(studentRow.totalRemainingCents).toBe(350_000_00n)
    expect(studentRow.openBillCount).toBe(2)

    expect(report.totals).toEqual({
      payerCount: 2,
      openBillCount: 3,
      runningInstallmentRemainingCents: 1_400_000_00n,
      overdueAmountCents: 150_000_00n,
      totalRemainingCents: 1_550_000_00n,
    })
  })

  it('builds single-student bill ledger excluding VOIDED from summary totals and computing payment summary', () => {
    const activeBill = makeBill({
      id: 'b-1',
      dueDate: YESTERDAY_WIB,
      totalAmountCents: 150_000_00n,
      paidAmountCents: 50_000_00n,
      status: 'PARTIAL',
    })
    const voidedBill = makeBill({
      id: 'b-2',
      billNumber: 'INV-202612-0002',
      status: 'VOIDED',
      totalAmountCents: 100_000_00n,
    })
    const payments: StudentPaymentRecord[] = [
      {
        id: 'p-1',
        receiptNumber: 'KWT-202612-0001',
        paymentDate: TODAY_WIB,
        payerUserId: STUDENT_USER,
        cashAccountId: 'ca-1',
        paymentMethod: 'CASH',
        totalAmountCents: 50_000_00n,
        proofFileId: null,
        proofFile: null,
        note: null,
        status: 'POSTED',
        voidReason: null,
        receivedBy: 'staff-1',
        journalEntryId: 'je-p1',
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
        allocations: [],
      },
      {
        id: 'p-2',
        receiptNumber: 'KWT-202612-0002',
        paymentDate: TODAY_WIB,
        payerUserId: STUDENT_USER,
        cashAccountId: 'ca-1',
        paymentMethod: 'CASH',
        totalAmountCents: 25_000_00n,
        proofFileId: null,
        proofFile: null,
        note: null,
        status: 'VOIDED',
        voidReason: 'Salah',
        receivedBy: 'staff-1',
        journalEntryId: 'je-p2',
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
        allocations: [],
      },
    ]

    const report = buildStudentBillsReport({
      asOfDate: TODAY_WIB,
      payerInfo: {
        userId: STUDENT_USER,
        payerKind: 'STUDENT',
        name: 'Santri Pertama',
        nis: '241001',
        registrationNumber: null,
        payerCode: '241001',
        gradeName: 'Kelas 7A',
        waveName: null,
        studentId: 'stu-1',
        admissionApplicationId: null,
        studentStatus: 'ACTIVE',
      },
      bills: [activeBill, voidedBill],
      payments,
    })

    expect(report.summary.totalBilledCents).toBe(150_000_00n)
    expect(report.summary.totalPaidCents).toBe(50_000_00n)
    expect(report.summary.overdueAmountCents).toBe(100_000_00n)
    expect(report.summary.totalRemainingCents).toBe(100_000_00n)
    expect(report.bills[0]?.isOverdue).toBe(true)
    expect(report.bills[1]?.isOverdue).toBe(false)
    expect(report.paymentsSummary.totalPostedAmountCents).toBe(50_000_00n)
    expect(report.paymentsSummary.postedCount).toBe(1)
    expect(report.paymentsSummary.voidedCount).toBe(1)
  })

  it('builds savings recap and savings card reconciling deposits - withdrawals === balance', () => {
    const accounts: SavingsAccountTotalsRecord[] = [
      {
        id: 'sav-1',
        userId: STUDENT_USER,
        currentBalanceCents: 180_000_00n,
        isActive: true,
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
        totalDepositsCents: 250_000_00n,
        totalWithdrawalsCents: 70_000_00n,
      },
    ]

    const recap = buildSavingsRecapReport({
      asOfDate: TODAY_WIB,
      accounts,
      studentsByUserId: new Map([
        [
          STUDENT_USER,
          {
            id: 'stu-1',
            userId: STUDENT_USER,
            nis: '241001',
            nisn: '001',
            status: 'ACTIVE',
            gradeId: 'g-1',
            gradeName: 'Kelas 7A',
            fullName: 'Santri Pertama',
          },
        ],
      ]),
    })

    expect(recap.items[0]).toMatchObject({
      studentName: 'Santri Pertama',
      nis: '241001',
      totalDepositsCents: 250_000_00n,
      totalWithdrawalsCents: 70_000_00n,
      currentBalanceCents: 180_000_00n,
    })
    expect(recap.totals).toEqual({
      accountCount: 1,
      totalDepositsCents: 250_000_00n,
      totalWithdrawalsCents: 70_000_00n,
      totalSavingsLiabilityCents: 180_000_00n,
    })

    const transactions: StudentSavingsTransactionRecord[] = [
      {
        id: 't-1',
        slipNumber: 'TAB-202612-0001',
        savingsAccountId: 'sav-1',
        transactionDate: YESTERDAY_WIB,
        type: 'OPENING_BALANCE',
        cashAccountId: 'ca-1',
        amountCents: 100_000_00n,
        balanceAfterCents: 100_000_00n,
        note: null,
        status: 'POSTED',
        voidReason: null,
        processedBy: 'staff-1',
        journalEntryId: 'je-1',
        createdAt: YESTERDAY_WIB,
        updatedAt: YESTERDAY_WIB,
      },
      {
        id: 't-2',
        slipNumber: 'TAB-202612-0002',
        savingsAccountId: 'sav-1',
        transactionDate: TODAY_WIB,
        type: 'DEPOSIT',
        cashAccountId: 'ca-1',
        amountCents: 150_000_00n,
        balanceAfterCents: 250_000_00n,
        note: null,
        status: 'VOIDED',
        voidReason: 'Salah nominal',
        processedBy: 'staff-1',
        journalEntryId: 'je-2',
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
      },
      {
        id: 't-3',
        slipNumber: 'TAB-202612-0003',
        savingsAccountId: 'sav-1',
        transactionDate: TODAY_WIB,
        type: 'WITHDRAWAL',
        cashAccountId: 'ca-1',
        amountCents: 40_000_00n,
        balanceAfterCents: 60_000_00n,
        note: null,
        status: 'POSTED',
        voidReason: null,
        processedBy: 'staff-1',
        journalEntryId: 'je-3',
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
      },
    ]

    const card = buildSavingsCardReport({
      asOfDate: TODAY_WIB,
      userId: STUDENT_USER,
      student: {
        id: 'stu-1',
        userId: STUDENT_USER,
        nis: '241001',
        nisn: '001',
        status: 'ACTIVE',
        gradeId: 'g-1',
        gradeName: 'Kelas 7A',
        fullName: 'Santri Pertama',
      },
      account: {
        id: 'sav-1',
        userId: STUDENT_USER,
        currentBalanceCents: 60_000_00n,
        isActive: true,
        createdAt: TODAY_WIB,
        updatedAt: TODAY_WIB,
      },
      transactions,
    })

    expect(card.totalDepositsCents).toBe(100_000_00n)
    expect(card.totalWithdrawalsCents).toBe(40_000_00n)
    expect(card.currentBalanceCents).toBe(60_000_00n)
    expect(card.transactions).toHaveLength(3)
  })
})
