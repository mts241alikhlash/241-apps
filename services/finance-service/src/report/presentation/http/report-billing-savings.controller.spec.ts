import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { GetArrearsReportUseCase } from '../../application/use-cases/get-arrears-report/get-arrears-report.use-case.js'
import type { GetSavingsCardReportUseCase } from '../../application/use-cases/get-savings-card-report/get-savings-card-report.use-case.js'
import type { GetSavingsRecapReportUseCase } from '../../application/use-cases/get-savings-recap-report/get-savings-recap-report.use-case.js'
import type { GetStudentBillsReportUseCase } from '../../application/use-cases/get-student-bills-report/get-student-bills-report.use-case.js'
import {
  ArrearsReportQueryDto,
  SavingsCardReportQueryDto,
  SavingsRecapReportQueryDto,
  StudentBillsReportQueryDto,
} from './dto/stage2-report-query.dto.js'
import { ReportBillingSavingsController } from './report-billing-savings.controller.js'

const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('ReportBillingSavingsController', () => {
  const reflector = new Reflector()

  it('enforces finance-reports.read and maps all four Stage 2 report DTOs', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const arrearsExecute = vi.fn().mockResolvedValue({
      asOfDate: NOW,
      items: [],
      totals: {
        payerCount: 0,
        openBillCount: 0,
        runningInstallmentRemainingCents: 0n,
        overdueAmountCents: 0n,
        totalRemainingCents: 0n,
      },
    })
    const studentBillsExecute = vi.fn().mockResolvedValue({
      asOfDate: NOW,
      payerInfo: {
        userId: USER_1,
        payerKind: 'STUDENT',
        name: 'Santri',
        nis: '241001',
        registrationNumber: null,
        payerCode: '241001',
        gradeName: 'Kelas 7',
        waveName: null,
        studentId: USER_1,
        admissionApplicationId: null,
        studentStatus: 'ACTIVE',
      },
      summary: {
        totalBilledCents: 0n,
        totalWaivedCents: 0n,
        totalWrittenOffCents: 0n,
        totalPaidCents: 0n,
        runningInstallmentRemainingCents: 0n,
        overdueAmountCents: 0n,
        totalRemainingCents: 0n,
        billCount: 0,
      },
      bills: [],
      paymentsSummary: {
        totalPostedAmountCents: 0n,
        postedCount: 0,
        voidedCount: 0,
        payments: [],
      },
    })
    const savingsRecapExecute = vi.fn().mockResolvedValue({
      asOfDate: NOW,
      items: [],
      totals: {
        accountCount: 0,
        totalDepositsCents: 0n,
        totalWithdrawalsCents: 0n,
        totalSavingsLiabilityCents: 0n,
      },
    })
    const savingsCardExecute = vi.fn().mockResolvedValue({
      asOfDate: NOW,
      accountId: null,
      userId: USER_1,
      studentId: USER_1,
      studentName: 'Santri',
      nis: '241001',
      gradeName: 'Kelas 7',
      isActive: true,
      totalDepositsCents: 0n,
      totalWithdrawalsCents: 0n,
      currentBalanceCents: 0n,
      transactions: [],
    })

    const controller = new ReportBillingSavingsController(
      { execute: arrearsExecute } as unknown as GetArrearsReportUseCase,
      {
        execute: studentBillsExecute,
      } as unknown as GetStudentBillsReportUseCase,
      {
        execute: savingsRecapExecute,
      } as unknown as GetSavingsRecapReportUseCase,
      { execute: savingsCardExecute } as unknown as GetSavingsCardReportUseCase,
      config,
    )

    const arrears = await controller.getArrears({})
    expect(arrears.asOfDate).toBe('2026-12-04')

    const studentBills = await controller.getStudentBills(USER_1, {})
    expect(studentBills.payerInfo.nis).toBe('241001')

    const savingsRecap = await controller.getSavingsRecap({})
    expect(savingsRecap.totals.totalSavingsLiability).toBe(0)

    const savingsCard = await controller.getSavingsCard(USER_1, {})
    expect(savingsCard.currentBalance).toBe(0)

    for (const method of [
      ReportBillingSavingsController.prototype.getArrears,
      ReportBillingSavingsController.prototype.getStudentBills,
      ReportBillingSavingsController.prototype.getSavingsRecap,
      ReportBillingSavingsController.prototype.getSavingsCard,
    ]) {
      expect(reflector.get<string[]>(PERMISSIONS_KEY, method)).toEqual([
        'finance-reports.read',
      ])
    }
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
        { type: 'query', metatype: ArrearsReportQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { academicYearId: null },
        { type: 'query', metatype: StudentBillsReportQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { isActive: null },
        { type: 'query', metatype: SavingsRecapReportQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { fromDate: null },
        { type: 'query', metatype: SavingsCardReportQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)
  })
})
