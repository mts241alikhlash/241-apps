import { BadRequestException, Injectable } from '@nestjs/common'
import { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import type { StudentStatusFilter } from '../../../../platform/student-lookup/student-lookup.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { PayerKind } from '../../../../shared/domain/enums.js'
import {
  EXPORT_FORMATS,
  type ExportFormat,
  REPORT_TYPES,
  type ReportExportPayload,
  type ReportType,
} from '../../../domain/entities/report.entity.js'
import { FinanceExcelBuilder } from '../../services/finance-excel.builder.js'
import { GetActivityReportUseCase } from '../get-activity-report/get-activity-report.use-case.js'
import { GetArrearsReportUseCase } from '../get-arrears-report/get-arrears-report.use-case.js'
import { GetBalanceSheetReportUseCase } from '../get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import { GetCashFlowReportUseCase } from '../get-cash-flow-report/get-cash-flow-report.use-case.js'
import { GetCashbookReportUseCase } from '../get-cashbook-report/get-cashbook-report.use-case.js'
import { GetFundCashbookReportUseCase } from '../get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import { GetGeneralLedgerReportUseCase } from '../get-general-ledger-report/get-general-ledger-report.use-case.js'
import { GetSavingsRecapReportUseCase } from '../get-savings-recap-report/get-savings-recap-report.use-case.js'
import { GetTrialBalanceReportUseCase } from '../get-trial-balance-report/get-trial-balance-report.use-case.js'

export interface ExportReportInput {
  reportType: string
  format?: string
  fromDate?: Date
  toDate?: Date
  asOfDate?: Date
  cashAccountId?: string
  fundId?: string
  accountId?: string
  payerKind?: PayerKind
  studentStatus?: StudentStatusFilter
  academicYearId?: string
  semesterId?: string
  overdueOnly?: boolean
  search?: string
  isActive?: boolean
}

export interface ExportReportResult {
  buffer: Buffer
  filename: string
  mimeType: string
}

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const FILENAME_PREFIX: Record<ReportType, string> = {
  cashbook: 'buku-kas-umum',
  'fund-cashbook': 'buku-kas-per-pos',
  'general-ledger': 'buku-besar',
  'trial-balance': 'neraca-saldo',
  activity: 'laporan-aktivitas-isak35',
  'balance-sheet': 'neraca-isak35',
  'cash-flow': 'laporan-arus-kas',
  arrears: 'rekap-tunggakan-piutang',
  'savings-recap': 'rekap-tabungan-santri',
}

@Injectable()
export class ExportReportUseCase {
  constructor(
    private readonly getCashbook: GetCashbookReportUseCase,
    private readonly getFundCashbook: GetFundCashbookReportUseCase,
    private readonly getGeneralLedger: GetGeneralLedgerReportUseCase,
    private readonly getTrialBalance: GetTrialBalanceReportUseCase,
    private readonly getActivity: GetActivityReportUseCase,
    private readonly getBalanceSheet: GetBalanceSheetReportUseCase,
    private readonly getCashFlow: GetCashFlowReportUseCase,
    private readonly getArrears: GetArrearsReportUseCase,
    private readonly getSavingsRecap: GetSavingsRecapReportUseCase,
    private readonly schoolProfile: ISchoolProfilePort,
    private readonly excelBuilder: FinanceExcelBuilder,
  ) {}

  async execute(input: ExportReportInput): Promise<ExportReportResult> {
    const reportType = this.assertReportType(input.reportType)
    const format = this.assertFormat(input.format ?? 'xlsx')

    const [payload, profile] = await Promise.all([
      this.loadPayload(reportType, input),
      this.schoolProfile.getProfile(),
    ])

    const buffer = await this.excelBuilder.build(payload, profile)
    return {
      buffer,
      filename: this.buildFilename(payload, format),
      mimeType: XLSX_MIME,
    }
  }

  private assertReportType(raw: string): ReportType {
    if (!REPORT_TYPES.includes(raw as ReportType)) {
      throw new BadRequestException(`Unsupported report type: ${raw}`)
    }
    return raw as ReportType
  }

  private assertFormat(raw: string): ExportFormat {
    if (!EXPORT_FORMATS.includes(raw as ExportFormat)) {
      throw new BadRequestException(`Unsupported export format: ${raw}`)
    }
    return raw as ExportFormat
  }

  private async loadPayload(
    reportType: ReportType,
    input: ExportReportInput,
  ): Promise<ReportExportPayload> {
    switch (reportType) {
      case 'cashbook':
        return {
          reportType,
          data: await this.getCashbook.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
            cashAccountId: input.cashAccountId,
            fundId: input.fundId,
          }),
        }
      case 'fund-cashbook':
        return {
          reportType,
          data: await this.getFundCashbook.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
            fundId: input.fundId,
          }),
        }
      case 'general-ledger':
        return {
          reportType,
          data: await this.getGeneralLedger.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
            accountId: input.accountId,
            fundId: input.fundId,
          }),
        }
      case 'trial-balance':
        return {
          reportType,
          data: await this.getTrialBalance.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
            asOfDate: input.asOfDate,
            fundId: input.fundId,
          }),
        }
      case 'activity':
        return {
          reportType,
          data: await this.getActivity.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
          }),
        }
      case 'balance-sheet':
        return {
          reportType,
          data: await this.getBalanceSheet.execute({
            asOfDate: input.asOfDate ?? input.toDate,
          }),
        }
      case 'cash-flow':
        return {
          reportType,
          data: await this.getCashFlow.execute({
            fromDate: input.fromDate,
            toDate: input.toDate,
            fundId: input.fundId,
          }),
        }
      case 'arrears':
        return {
          reportType,
          data: await this.getArrears.execute({
            asOfDate: input.asOfDate ?? input.toDate,
            payerKind: input.payerKind,
            studentStatus: input.studentStatus,
            fundId: input.fundId,
            academicYearId: input.academicYearId,
            semesterId: input.semesterId,
            overdueOnly: input.overdueOnly,
            search: input.search,
          }),
        }
      case 'savings-recap':
        return {
          reportType,
          data: await this.getSavingsRecap.execute({
            asOfDate: input.asOfDate ?? input.toDate,
            search: input.search,
            isActive: input.isActive,
          }),
        }
    }
  }

  private buildFilename(
    payload: ReportExportPayload,
    format: ExportFormat,
  ): string {
    const prefix = FILENAME_PREFIX[payload.reportType]
    if (
      payload.reportType === 'balance-sheet' ||
      payload.reportType === 'trial-balance' ||
      payload.reportType === 'arrears' ||
      payload.reportType === 'savings-recap'
    ) {
      return `${prefix}-${formatWibDate(payload.data.asOfDate)}.${format}`
    }
    return `${prefix}-${formatWibDate(payload.data.fromDate)}-${formatWibDate(payload.data.toDate)}.${format}`
  }
}
