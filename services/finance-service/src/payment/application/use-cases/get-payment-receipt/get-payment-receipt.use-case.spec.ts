import { NotFoundException } from '@nestjs/common'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type {
  ISchoolProfilePort,
  SchoolProfile,
} from '../../../../platform/school-profile/school-profile.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { GetPaymentReceiptUseCase } from './get-payment-receipt.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: 'user-1',
  cashAccountId: 'cash-1',
  paymentMethod: 'TRANSFER',
  totalAmountCents: 250_000_00n,
  proofFileId: null,
  proofFile: null,
  note: 'Cicilan 1',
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
      billItemId: 'item-1',
      amountCents: 150_000_00n,
      createdAt: NOW,
    },
    {
      id: 'alloc-2',
      paymentId: 'pay-1',
      billId: 'bill-1',
      billItemId: 'item-2',
      amountCents: 100_000_00n,
      createdAt: NOW,
    },
  ],
}

const SAMPLE_BILL: StudentBillRecord = {
  id: 'bill-1',
  billNumber: 'INV-202612-0001',
  payerUserId: 'user-1',
  payerKind: 'APPLICANT',
  payerNameSnapshot: 'Calon Santri PPDB',
  payerCodeSnapshot: 'PPDB-2026-0042',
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
  paidAmountCents: 250_000_00n,
  status: 'PARTIAL',
  maxInstallmentSemesters: 4,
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
      feeTypeId: 'ft-1',
      fundId: 'fund-ppdb',
      categoryId: 'cat-1',
      receivableCoaId: 'coa-1202',
      revenueCoaId: 'coa-4102',
      description: 'Biaya Gedung PPDB',
      periodYear: null,
      periodMonth: null,
      amountCents: 900_000_00n,
      waivedAmountCents: 0n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 150_000_00n,
      isVoided: false,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'item-2',
      billId: 'bill-1',
      payerUserId: 'user-1',
      feeTypeId: 'ft-2',
      fundId: 'fund-ppdb',
      categoryId: 'cat-2',
      receivableCoaId: 'coa-1202',
      revenueCoaId: 'coa-4102',
      description: 'Biaya Seragam PPDB',
      periodYear: null,
      periodMonth: null,
      amountCents: 400_000_00n,
      waivedAmountCents: 0n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 100_000_00n,
      isVoided: false,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  adjustments: [],
}

const SAMPLE_CASH_ACCOUNT: CashAccount = {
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

function createHarness(
  payment: StudentPaymentRecord | null = SAMPLE_PAYMENT,
  profile: SchoolProfile | null = {
    name: 'MTs Persis 241 Al-Ikhlash Garut',
    email: 'info@mts241.sch.id',
    phone: '0262-123456',
    nsm: '121232050001',
    npsn: '20277777',
    address: 'Garut',
  },
) {
  const payments: IPaymentRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn().mockResolvedValue(payment),
    findByIdForUpdate: vi.fn(),
    create: vi.fn(),
    markVoided: vi.fn(),
    attachProofFile: vi.fn(),
    findActiveDepositForPayment: vi.fn(),
  }
  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn().mockResolvedValue([SAMPLE_BILL]),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn(),
    acquireMonthlyLock: vi.fn(),
    findMonthlyBilledPayerUserIds: vi.fn(),
    createBill: vi.fn(),
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn(),
  }
  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(SAMPLE_CASH_ACCOUNT),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }
  const schoolProfile: ISchoolProfilePort = {
    getProfile: vi.fn().mockResolvedValue(profile),
  }
  const useCase = new GetPaymentReceiptUseCase(
    payments,
    bills,
    cashAccounts,
    schoolProfile,
  )
  return { useCase, bills, cashAccounts, schoolProfile }
}

describe('GetPaymentReceiptUseCase', () => {
  it('builds receipt with school letterhead, itemized allocations, and remaining balances', async () => {
    const { useCase } = createHarness()

    const receipt = await useCase.execute('pay-1')

    expect(receipt.school.name).toBe('MTs Persis 241 Al-Ikhlash Garut')
    expect(receipt.receiptNumber).toBe('KWT-202612-0001')
    expect(receipt.cashAccountName).toBe('Kas Tunai Bendahara')
    expect(receipt.payerName).toBe('Calon Santri PPDB')
    expect(receipt.payerCode).toBe('PPDB-2026-0042')
    expect(receipt.totalAmountCents).toBe(250_000_00n)
    expect(receipt.remainingAmountCents).toBe(1_050_000_00n)
    expect(receipt.items).toHaveLength(2)
    expect(receipt.items[0]?.billItemRemainingAmountCents).toBe(750_000_00n)
    expect(receipt.items[1]?.billItemRemainingAmountCents).toBe(300_000_00n)
    expect(receipt.bills).toHaveLength(1)
    expect(receipt.bills[0]?.remainingAmountCents).toBe(1_050_000_00n)
  })

  it('falls back to default school name when ISchoolProfilePort returns null and throws 404 when payment missing', async () => {
    const nullProfileHarness = createHarness(SAMPLE_PAYMENT, null)
    const receipt = await nullProfileHarness.useCase.execute('pay-1')
    expect(receipt.school).toEqual({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: null,
      phone: null,
      nsm: null,
      npsn: null,
      address: null,
    })

    const missingHarness = createHarness(null)
    await expect(missingHarness.useCase.execute('missing')).rejects.toThrow(
      NotFoundException,
    )
  })

  it('rejects cross-payer access with 404 before querying bills, cashAccounts, or schoolProfile', async () => {
    const harness = createHarness()

    await expect(
      harness.useCase.execute('pay-1', 'other-user-id'),
    ).rejects.toThrow(NotFoundException)

    expect(harness.bills.findByIds).not.toHaveBeenCalled()
    expect(harness.cashAccounts.findById).not.toHaveBeenCalled()
    expect(harness.schoolProfile.getProfile).not.toHaveBeenCalled()
  })
})
