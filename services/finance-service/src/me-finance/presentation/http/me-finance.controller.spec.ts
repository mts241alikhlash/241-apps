import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { GetMeFinanceSummaryUseCase } from '../../application/use-cases/get-me-finance-summary/get-me-finance-summary.use-case.js'
import type { GetMePaymentReceiptUseCase } from '../../application/use-cases/get-me-payment-receipt/get-me-payment-receipt.use-case.js'
import type { GetMeSavingsUseCase } from '../../application/use-cases/get-me-savings/get-me-savings.use-case.js'
import type { ListMeBillsUseCase } from '../../application/use-cases/list-me-bills/list-me-bills.use-case.js'
import type { ListMePaymentsUseCase } from '../../application/use-cases/list-me-payments/list-me-payments.use-case.js'
import {
  MeBillsQueryDto,
  MePaymentsQueryDto,
  MeSavingsQueryDto,
} from './dto/me-finance-query.dto.js'
import { MeFinanceController } from './me-finance.controller.js'

const STUDENT: AuthenticatedUser = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  identifier: 'santri-1',
  sessionId: 'session-1',
  roles: ['STUDENT'],
}

const UUID_1 = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('MeFinanceController', () => {
  const reflector = new Reflector()

  it('enforces read-own permissions, scopes every call to user.id, and maps DTOs', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const summaryExecute = vi.fn().mockResolvedValue({
      runningInstallmentRemainingCents: 1_200_000_00n,
      overdueAmountCents: 150_000_00n,
      totalRemainingCents: 1_350_000_00n,
      unpaidBillCount: 2,
      totalPaidAmountCents: 300_000_00n,
      paymentCount: 1,
      recentPayments: [],
      savingsAccountId: null,
      savingsBalanceCents: 0n,
    })
    const billsExecute = vi.fn().mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })
    const paymentsExecute = vi.fn().mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })
    const receiptExecute = vi.fn().mockResolvedValue({
      school: {
        name: 'MTs Persis 241 Al-Ikhlash',
        email: null,
        phone: null,
        nsm: null,
        npsn: null,
        address: null,
      },
      paymentId: UUID_1,
      receiptNumber: 'KWT-202612-0001',
      paymentDate: NOW,
      payerUserId: STUDENT.id,
      payerKind: 'STUDENT',
      payerName: 'Santri',
      payerCode: '241001',
      cashAccountId: UUID_1,
      cashAccountName: 'Kas Tunai',
      paymentMethod: 'CASH',
      totalAmountCents: 300_000_00n,
      remainingAmountCents: 1_200_000_00n,
      status: 'POSTED',
      note: null,
      voidReason: null,
      receivedBy: UUID_1,
      journalEntryId: UUID_1,
      createdAt: NOW,
      items: [],
      bills: [],
    })
    const savingsExecute = vi.fn().mockResolvedValue({
      data: [],
      meta: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        accountId: null,
        userId: STUDENT.id,
        currentBalanceCents: 0n,
        isActive: true,
      },
    })

    const controller = new MeFinanceController(
      { execute: summaryExecute } as unknown as GetMeFinanceSummaryUseCase,
      { execute: billsExecute } as unknown as ListMeBillsUseCase,
      { execute: paymentsExecute } as unknown as ListMePaymentsUseCase,
      { execute: receiptExecute } as unknown as GetMePaymentReceiptUseCase,
      { execute: savingsExecute } as unknown as GetMeSavingsUseCase,
      config,
    )

    const summary = await controller.getSummary(STUDENT)
    expect(summary.runningInstallmentRemaining).toBe(1_200_000)
    expect(summary.overdueAmount).toBe(150_000)
    expect(summary.totalRemaining).toBe(1_350_000)
    expect(summary.savingsBalance).toBe(0)
    expect(summaryExecute).toHaveBeenCalledWith(STUDENT.id)

    await controller.listBills(STUDENT, { page: 1, limit: 10 })
    expect(billsExecute).toHaveBeenCalledWith(
      expect.objectContaining({ payerUserId: STUDENT.id }),
    )

    await controller.listPayments(STUDENT, { page: 1, limit: 10 })
    expect(paymentsExecute).toHaveBeenCalledWith(
      expect.objectContaining({ payerUserId: STUDENT.id }),
    )

    const receipt = await controller.getPaymentReceipt(STUDENT, UUID_1)
    expect(receipt.receiptNumber).toBe('KWT-202612-0001')
    expect(receiptExecute).toHaveBeenCalledWith(UUID_1, STUDENT.id)

    const savings = await controller.getSavings(STUDENT, { page: 1, limit: 10 })
    expect(savings.meta.currentBalance).toBe(0)
    expect(savingsExecute).toHaveBeenCalledWith(
      expect.objectContaining({ userId: STUDENT.id }),
    )

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        MeFinanceController.prototype.getSummary,
      ),
    ).toEqual(['finance-bills.read-own'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        MeFinanceController.prototype.listBills,
      ),
    ).toEqual(['finance-bills.read-own'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        MeFinanceController.prototype.listPayments,
      ),
    ).toEqual(['finance-bills.read-own'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        MeFinanceController.prototype.getPaymentReceipt,
      ),
    ).toEqual(['finance-bills.read-own'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        MeFinanceController.prototype.getSavings,
      ),
    ).toEqual(['finance-savings.read-own'])
  })

  it('rejects null on non-nullable optional query DTO fields', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    })

    await expect(
      pipe.transform(
        { overdueOnly: null },
        { type: 'query', metatype: MeBillsQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { fromDate: null },
        { type: 'query', metatype: MePaymentsQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { type: null },
        { type: 'query', metatype: MeSavingsQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)
  })
})
