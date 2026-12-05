import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { GetActivityReportUseCase } from '../../application/use-cases/get-activity-report/get-activity-report.use-case.js'
import { GetBalanceSheetReportUseCase } from '../../application/use-cases/get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import { GetGeneralLedgerReportUseCase } from '../../application/use-cases/get-general-ledger-report/get-general-ledger-report.use-case.js'
import { GetTrialBalanceReportUseCase } from '../../application/use-cases/get-trial-balance-report/get-trial-balance-report.use-case.js'
import {
  GeneralLedgerReportResponseDto,
  TrialBalanceReportResponseDto,
} from './dto/accounting-report.dto.js'
import {
  ActivityReportResponseDto,
  BalanceSheetReportResponseDto,
} from './dto/isak35-report.dto.js'
import {
  ActivityReportQueryDto,
  BalanceSheetReportQueryDto,
  GeneralLedgerReportQueryDto,
  TrialBalanceReportQueryDto,
} from './dto/report-query.dto.js'

@ApiTags('Finance Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-reports')
export class ReportController {
  constructor(
    private readonly getGeneralLedgerUseCase: GetGeneralLedgerReportUseCase,
    private readonly getTrialBalanceUseCase: GetTrialBalanceReportUseCase,
    private readonly getActivityUseCase: GetActivityReportUseCase,
    private readonly getBalanceSheetUseCase: GetBalanceSheetReportUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('general-ledger')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Get General Ledger report per COA account' })
  @ApiResponse({ status: 200, type: GeneralLedgerReportResponseDto })
  async getGeneralLedger(
    @Query() query: GeneralLedgerReportQueryDto,
  ): Promise<GeneralLedgerReportResponseDto> {
    const report = await this.getGeneralLedgerUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
      accountId: query.accountId,
      fundId: query.fundId,
    })
    return GeneralLedgerReportResponseDto.fromDomain(report)
  }

  @Get('trial-balance')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Get Trial Balance report' })
  @ApiResponse({ status: 200, type: TrialBalanceReportResponseDto })
  async getTrialBalance(
    @Query() query: TrialBalanceReportQueryDto,
  ): Promise<TrialBalanceReportResponseDto> {
    const report = await this.getTrialBalanceUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
      asOfDate: this.optDate(query.asOfDate),
      fundId: query.fundId,
    })
    return TrialBalanceReportResponseDto.fromDomain(report)
  }

  @Get('activity')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Get ISAK 35 Activity Statement report' })
  @ApiResponse({ status: 200, type: ActivityReportResponseDto })
  async getActivity(
    @Query() query: ActivityReportQueryDto,
  ): Promise<ActivityReportResponseDto> {
    const report = await this.getActivityUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
    })
    return ActivityReportResponseDto.fromDomain(report)
  }

  @Get('balance-sheet')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary: 'Get ISAK 35 Balance Sheet (Laporan Posisi Keuangan) report',
  })
  @ApiResponse({ status: 200, type: BalanceSheetReportResponseDto })
  async getBalanceSheet(
    @Query() query: BalanceSheetReportQueryDto,
  ): Promise<BalanceSheetReportResponseDto> {
    const report = await this.getBalanceSheetUseCase.execute({
      asOfDate: this.optDate(query.asOfDate),
    })
    return BalanceSheetReportResponseDto.fromDomain(report)
  }

  private optDate(value?: string): Date | undefined {
    if (!value) return undefined
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return parseAccountingDate(value, timeZone)
  }
}
