import { ConfigService } from '@nestjs/config'
import type { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { StudentPaymentRecord } from '../../../../payment/domain/entities/payment.entity.js'
import type { IPaymentReadPort } from '../../../../payment/domain/repositories/payment-read.port.js'
import type { IPaymentRepository } from '../../../../payment/domain/repositories/payment.repository.js'
import type { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import { GetMeFinanceSummaryUseCase } from './get-me-finance-summary.use-case.js'

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: USER_ID,
  cashAccountId: 'ca-1',
  paymentMethod: 'CASH',
  totalAmountCents: 300_000_00n,
  proofFileId: null,
  proofFile: null,
  note: 'Cicilan 1',
  status: 'POSTED',
  voidReason: null,
  receivedBy: 'staff-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [],
}

describe('GetMeFinanceSummaryUseCase', () => {
  it('returns unpaid split (running vs overdue), payment totals, and 0 savings gracefully when no savings account exists', async () => {
    const billReads = {
      getPayerReceivablesSummary: vi.fn().mockResolvedValue({
        runningInstallmentRemainingCents: 1_200_000_00n,
        overdueAmountCents: 150_000_00n,
        totalRemainingCents: 1_350_000_00n,
        unpaidBillCount: 2,
      }),
    } as unknown as IBillReadPort

    const paymentReads = {
      getPayerPaymentSummary: vi.fn().mockResolvedValue({
        totalPostedAmountCents: 300_000_00n,
        postedCount: 1,
        voidedCount: 0,
      }),
    } as unknown as IPaymentReadPort

    const payments = {
      findPaginated: vi.fn().mockResolvedValue({
        data: [SAMPLE_PAYMENT],
        meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
      }),
    } as unknown as IPaymentRepository

    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue(null),
    } as unknown as ISavingsRepository

    const useCase = new GetMeFinanceSummaryUseCase(
      billReads,
      paymentReads,
      payments,
      savings,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const summary = await useCase.execute(USER_ID)

    expect(summary.runningInstallmentRemainingCents).toBe(1_200_000_00n)
    expect(summary.overdueAmountCents).toBe(150_000_00n)
    expect(summary.totalRemainingCents).toBe(1_350_000_00n)
    expect(summary.unpaidBillCount).toBe(2)
    expect(summary.totalPaidAmountCents).toBe(300_000_00n)
    expect(summary.paymentCount).toBe(1)
    expect(summary.recentPayments).toEqual([SAMPLE_PAYMENT])
    expect(summary.savingsAccountId).toBeNull()
    expect(summary.savingsBalanceCents).toBe(0n)
  })

  it('includes existing savings account balance when present', async () => {
    const billReads = {
      getPayerReceivablesSummary: vi.fn().mockResolvedValue({
        runningInstallmentRemainingCents: 0n,
        overdueAmountCents: 0n,
        totalRemainingCents: 0n,
        unpaidBillCount: 0,
      }),
    } as unknown as IBillReadPort

    const paymentReads = {
      getPayerPaymentSummary: vi.fn().mockResolvedValue({
        totalPostedAmountCents: 0n,
        postedCount: 0,
        voidedCount: 0,
      }),
    } as unknown as IPaymentReadPort

    const payments = {
      findPaginated: vi.fn().mockResolvedValue({
        data: [],
        meta: { page: 1, limit: 5, total: 0, totalPages: 0 },
      }),
    } as unknown as IPaymentRepository

    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue({
        id: 'sav-acc-1',
        userId: USER_ID,
        currentBalanceCents: 250_000_00n,
        isActive: true,
        createdAt: NOW,
        updatedAt: NOW,
      }),
    } as unknown as ISavingsRepository

    const useCase = new GetMeFinanceSummaryUseCase(
      billReads,
      paymentReads,
      payments,
      savings,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const summary = await useCase.execute(USER_ID)

    expect(summary.savingsAccountId).toBe('sav-acc-1')
    expect(summary.savingsBalanceCents).toBe(250_000_00n)
  })
})
