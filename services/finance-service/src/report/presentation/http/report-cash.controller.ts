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
import { GetCashFlowReportUseCase } from '../../application/use-cases/get-cash-flow-report/get-cash-flow-report.use-case.js'
import { GetCashbookReportUseCase } from '../../application/use-cases/get-cashbook-report/get-cashbook-report.use-case.js'
import { GetFundCashbookReportUseCase } from '../../application/use-cases/get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import {
  CashbookReportResponseDto,
  FundCashbookReportResponseDto,
} from './dto/cashbook-report.dto.js'
import { CashFlowReportResponseDto } from './dto/isak35-report.dto.js'
import {
  CashFlowReportQueryDto,
  CashbookReportQueryDto,
  FundCashbookReportQueryDto,
} from './dto/report-query.dto.js'

@ApiTags('Finance Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-reports')
export class ReportCashController {
  constructor(
    private readonly getCashbookUseCase: GetCashbookReportUseCase,
    private readonly getFundCashbookUseCase: GetFundCashbookReportUseCase,
    private readonly getCashFlowUseCase: GetCashFlowReportUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('cashbook')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Get General Cashbook (BKU) report' })
  @ApiResponse({ status: 200, type: CashbookReportResponseDto })
  async getCashbook(
    @Query() query: CashbookReportQueryDto,
  ): Promise<CashbookReportResponseDto> {
    const report = await this.getCashbookUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
      cashAccountId: query.cashAccountId,
      fundId: query.fundId,
    })
    return CashbookReportResponseDto.fromDomain(report)
  }

  @Get('fund-cashbook')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary: 'Get Fund Cashbook report broken down by category',
  })
  @ApiResponse({ status: 200, type: FundCashbookReportResponseDto })
  async getFundCashbook(
    @Query() query: FundCashbookReportQueryDto,
  ): Promise<FundCashbookReportResponseDto> {
    const report = await this.getFundCashbookUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
      fundId: query.fundId,
    })
    return FundCashbookReportResponseDto.fromDomain(report)
  }

  @Get('cash-flow')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Get Cash Flow Statement report' })
  @ApiResponse({ status: 200, type: CashFlowReportResponseDto })
  async getCashFlow(
    @Query() query: CashFlowReportQueryDto,
  ): Promise<CashFlowReportResponseDto> {
    const report = await this.getCashFlowUseCase.execute({
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
      fundId: query.fundId,
    })
    return CashFlowReportResponseDto.fromDomain(report)
  }

  private optDate(value?: string): Date | undefined {
    if (!value) return undefined
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return parseAccountingDate(value, timeZone)
  }
}
