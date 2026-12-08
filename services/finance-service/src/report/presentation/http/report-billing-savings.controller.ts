import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { GetArrearsReportUseCase } from '../../application/use-cases/get-arrears-report/get-arrears-report.use-case.js'
import { GetSavingsCardReportUseCase } from '../../application/use-cases/get-savings-card-report/get-savings-card-report.use-case.js'
import { GetSavingsRecapReportUseCase } from '../../application/use-cases/get-savings-recap-report/get-savings-recap-report.use-case.js'
import { GetStudentBillsReportUseCase } from '../../application/use-cases/get-student-bills-report/get-student-bills-report.use-case.js'
import {
  ArrearsReportResponseDto,
  StudentBillsReportResponseDto,
} from './dto/arrears-report.dto.js'
import {
  SavingsCardReportResponseDto,
  SavingsRecapReportResponseDto,
} from './dto/savings-report.dto.js'
import {
  ArrearsReportQueryDto,
  SavingsCardReportQueryDto,
  SavingsRecapReportQueryDto,
  StudentBillsReportQueryDto,
} from './dto/stage2-report-query.dto.js'

@ApiTags('Finance Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-reports')
export class ReportBillingSavingsController {
  constructor(
    private readonly getArrearsUseCase: GetArrearsReportUseCase,
    private readonly getStudentBillsUseCase: GetStudentBillsReportUseCase,
    private readonly getSavingsRecapUseCase: GetSavingsRecapReportUseCase,
    private readonly getSavingsCardUseCase: GetSavingsCardReportUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('arrears')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary:
      'Get open bills & arrears report grouped by payer (running installments vs overdue)',
  })
  @ApiResponse({ status: 200, type: ArrearsReportResponseDto })
  async getArrears(
    @Query() query: ArrearsReportQueryDto,
  ): Promise<ArrearsReportResponseDto> {
    const report = await this.getArrearsUseCase.execute({
      asOfDate: this.optDate(query.asOfDate),
      payerKind: query.payerKind,
      fundId: query.fundId,
      academicYearId: query.academicYearId,
      semesterId: query.semesterId,
      overdueOnly: query.overdueOnly,
      studentStatus: query.studentStatus,
      search: query.search,
    })
    return ArrearsReportResponseDto.fromDomain(report)
  }

  @Get('student-bills/:userId')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary:
      'Get full individual bill and payment ledger for a student or applicant',
  })
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentBillsReportResponseDto })
  async getStudentBills(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: StudentBillsReportQueryDto,
  ): Promise<StudentBillsReportResponseDto> {
    const report = await this.getStudentBillsUseCase.execute({
      userId,
      asOfDate: this.optDate(query.asOfDate),
      academicYearId: query.academicYearId,
      fundId: query.fundId,
    })
    return StudentBillsReportResponseDto.fromDomain(report)
  }

  @Get('savings-recap')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary:
      'Get student savings recap report with deposits, withdrawals, balances, and liability total',
  })
  @ApiResponse({ status: 200, type: SavingsRecapReportResponseDto })
  async getSavingsRecap(
    @Query() query: SavingsRecapReportQueryDto,
  ): Promise<SavingsRecapReportResponseDto> {
    const report = await this.getSavingsRecapUseCase.execute({
      asOfDate: this.optDate(query.asOfDate),
      search: query.search,
      isActive: query.isActive,
    })
    return SavingsRecapReportResponseDto.fromDomain(report)
  }

  @Get('savings-card/:userId')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary:
      'Get individual student savings card with chronological transactions',
  })
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiResponse({ status: 200, type: SavingsCardReportResponseDto })
  async getSavingsCard(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: SavingsCardReportQueryDto,
  ): Promise<SavingsCardReportResponseDto> {
    const report = await this.getSavingsCardUseCase.execute({
      userId,
      asOfDate: this.optDate(query.asOfDate),
      fromDate: this.optDate(query.fromDate),
      toDate: this.optDate(query.toDate),
    })
    return SavingsCardReportResponseDto.fromDomain(report)
  }

  private optDate(value?: string): Date | undefined {
    if (!value) return undefined
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return parseAccountingDate(value, timeZone)
  }
}
