import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import { IPaymentReadPort } from '../../../../payment/domain/repositories/payment-read.port.js'
import type { StudentBillsReport } from '../../../domain/entities/stage2-report.entity.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { buildStudentBillsReport } from '../../../domain/policies/stage2-reports.policy.js'
import { PayerDirectoryService } from '../../services/payer-directory.service.js'

export interface GetStudentBillsReportInput {
  userId: string
  asOfDate?: Date
  academicYearId?: string
  fundId?: string
}

@Injectable()
export class GetStudentBillsReportUseCase {
  constructor(
    private readonly billReads: IBillReadPort,
    private readonly paymentReads: IPaymentReadPort,
    private readonly directory: PayerDirectoryService,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetStudentBillsReportInput,
  ): Promise<StudentBillsReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const asOfDate = resolveAsOfDate({ asOfDate: input.asOfDate, timeZone })

    const [bills, payments] = await Promise.all([
      this.billReads.findAllByPayerUserId(input.userId, {
        academicYearId: input.academicYearId,
        fundId: input.fundId,
      }),
      this.paymentReads.findAllByPayerUserId(input.userId),
    ])

    const payerInfo = await this.directory.findOptionalPayerByUserId(
      input.userId,
      bills,
    )
    if (!payerInfo) {
      if (payments.length === 0) {
        throw new NotFoundException('Payer not found')
      }
      return buildStudentBillsReport({
        asOfDate,
        payerInfo: {
          userId: input.userId,
          payerKind: 'STUDENT',
          name: '',
          nis: null,
          registrationNumber: null,
          payerCode: '',
          gradeName: null,
          waveName: null,
          studentId: null,
          admissionApplicationId: null,
          studentStatus: null,
        },
        bills,
        payments,
        fundId: input.fundId,
      })
    }

    return buildStudentBillsReport({
      asOfDate,
      payerInfo,
      bills,
      payments,
      fundId: input.fundId,
    })
  }
}
