import { Injectable } from '@nestjs/common'
import { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { BudgetExcelBuilder } from '../../services/budget-excel.builder.js'
import { GetBudgetRealizationUseCase } from '../get-budget-realization/get-budget-realization.use-case.js'

export interface ExportBudgetRealizationResult {
  buffer: Buffer
  filename: string
  mimeType: string
}

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

@Injectable()
export class ExportBudgetRealizationUseCase {
  constructor(
    private readonly getBudgetRealization: GetBudgetRealizationUseCase,
    private readonly schoolProfile: ISchoolProfilePort,
    private readonly excelBuilder: BudgetExcelBuilder,
  ) {}

  async execute(id: string): Promise<ExportBudgetRealizationResult> {
    const [report, profile] = await Promise.all([
      this.getBudgetRealization.execute(id),
      this.schoolProfile.getProfile(),
    ])

    const buffer = await this.excelBuilder.buildRealizationWorkbook(
      report,
      profile,
    )
    const filename = `realisasi-rapbm-v${report.plan.version}-${formatWibDate(report.plan.startDate)}-${formatWibDate(report.plan.endDate)}.xlsx`

    return {
      buffer,
      filename,
      mimeType: XLSX_MIME,
    }
  }
}
