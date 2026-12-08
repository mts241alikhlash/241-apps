import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { StudentStatusFilter } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { PayerKind } from '../../../../shared/domain/enums.js'
import type { ArrearsReport } from '../../../domain/entities/stage2-report.entity.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { buildArrearsReport } from '../../../domain/policies/stage2-reports.policy.js'
import { PayerDirectoryService } from '../../services/payer-directory.service.js'

export interface GetArrearsReportInput {
  asOfDate?: Date
  payerKind?: PayerKind
  fundId?: string
  academicYearId?: string
  semesterId?: string
  overdueOnly?: boolean
  studentStatus?: StudentStatusFilter
  search?: string
}

@Injectable()
export class GetArrearsReportUseCase {
  constructor(
    private readonly billReads: IBillReadPort,
    private readonly directory: PayerDirectoryService,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetArrearsReportInput): Promise<ArrearsReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const asOfDate = resolveAsOfDate({ asOfDate: input.asOfDate, timeZone })

    const bills = await this.billReads.findUnpaidBills({
      payerKind: input.payerKind,
      fundId: input.fundId,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      overdueOnly: input.overdueOnly,
      todayWib: asOfDate,
      search: input.search,
    })

    const directory = await this.directory.resolveForBills(bills)
    return buildArrearsReport({
      asOfDate,
      bills,
      directory,
      fundId: input.fundId,
      overdueOnly: input.overdueOnly,
      studentStatus: input.studentStatus,
    })
  }
}
