import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { IPaymentReadPort } from '../../../../payment/domain/repositories/payment-read.port.js'
import type { PayerDirectoryService } from '../../services/payer-directory.service.js'
import { GetStudentBillsReportUseCase } from './get-student-bills-report.use-case.js'

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'

describe('GetStudentBillsReportUseCase', () => {
  it('throws NotFoundException when payer does not exist in directory and has no bills or payments', async () => {
    const billReads = {
      findAllByPayerUserId: vi.fn().mockResolvedValue([]),
    } as unknown as IBillReadPort
    const paymentReads = {
      findAllByPayerUserId: vi.fn().mockResolvedValue([]),
    } as unknown as IPaymentReadPort
    const directory = {
      findOptionalPayerByUserId: vi.fn().mockResolvedValue(null),
    } as unknown as PayerDirectoryService

    const useCase = new GetStudentBillsReportUseCase(
      billReads,
      paymentReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    await expect(useCase.execute({ userId: USER_ID })).rejects.toThrow(
      NotFoundException,
    )
  })

  it('returns empty bill ledger cleanly when student exists with no bills', async () => {
    const billReads = {
      findAllByPayerUserId: vi.fn().mockResolvedValue([]),
    } as unknown as IBillReadPort
    const paymentReads = {
      findAllByPayerUserId: vi.fn().mockResolvedValue([]),
    } as unknown as IPaymentReadPort
    const directory = {
      findOptionalPayerByUserId: vi.fn().mockResolvedValue({
        userId: USER_ID,
        payerKind: 'STUDENT',
        name: 'Santri',
        nis: '241001',
        registrationNumber: null,
        payerCode: '241001',
        gradeName: 'Kelas 7',
        waveName: null,
        studentId: 'stu-1',
        admissionApplicationId: null,
        studentStatus: 'ACTIVE',
      }),
    } as unknown as PayerDirectoryService

    const useCase = new GetStudentBillsReportUseCase(
      billReads,
      paymentReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({ userId: USER_ID })
    expect(result.payerInfo.nis).toBe('241001')
    expect(result.bills).toEqual([])
    expect(result.summary.totalRemainingCents).toBe(0n)
  })
})
