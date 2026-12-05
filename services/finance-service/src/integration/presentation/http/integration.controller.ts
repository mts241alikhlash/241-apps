import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { ListAdmissionPaymentsUseCase } from '../../application/use-cases/list-admission-payments/list-admission-payments.use-case.js'
import { ListPayrollRunsUseCase } from '../../application/use-cases/list-payroll-runs/list-payroll-runs.use-case.js'
import { PostAdmissionPaymentsUseCase } from '../../application/use-cases/post-admission-payments/post-admission-payments.use-case.js'
import { PostPayrollRunUseCase } from '../../application/use-cases/post-payroll-run/post-payroll-run.use-case.js'
import {
  ListAdmissionPaymentsQueryDto,
  ListPayrollRunsQueryDto,
  PostAdmissionPaymentsRequestDto,
  PostPayrollRunRequestDto,
} from './dto/integration-request.dto.js'
import {
  AdmissionPaymentIntegrationItemDto,
  PayrollRunIntegrationItemDto,
  PostAdmissionPaymentsResponseDto,
  PostPayrollRunResponseDto,
} from './dto/integration-response.dto.js'

@ApiTags('Finance Integrations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-integrations')
export class IntegrationController {
  constructor(
    private readonly listAdmissionPayments: ListAdmissionPaymentsUseCase,
    private readonly postAdmissionPayments: PostAdmissionPaymentsUseCase,
    private readonly listPayrollRuns: ListPayrollRunsUseCase,
    private readonly postPayrollRun: PostPayrollRunUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('admission-payments')
  @RequirePermissions('finance-integrations.read')
  @ApiOperation({
    summary:
      'List verified and imported PPDB payments with import status flags',
  })
  @ApiResponse({ status: 200, type: [AdmissionPaymentIntegrationItemDto] })
  async getAdmissionPayments(
    @Query() query: ListAdmissionPaymentsQueryDto,
  ): Promise<AdmissionPaymentIntegrationItemDto[]> {
    const items = await this.listAdmissionPayments.execute({
      limit: query.limit,
    })
    return items.map((item) =>
      AdmissionPaymentIntegrationItemDto.fromDomain(item),
    )
  }

  @Post('admission-payments/post')
  @RequirePermissions('finance-integrations.post')
  @ApiOperation({
    summary:
      'Import verified PPDB payments into cash ledger (ADMISSION_IMPORT)',
  })
  @ApiResponse({ status: 201, type: PostAdmissionPaymentsResponseDto })
  async postAdmissions(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PostAdmissionPaymentsRequestDto,
  ): Promise<PostAdmissionPaymentsResponseDto> {
    const result = await this.postAdmissionPayments.execute({
      paymentIds: dto.paymentIds,
      cashAccountId: dto.cashAccountId,
      transactionDate: parseAccountingDate(
        dto.transactionDate,
        this.timeZone(),
      ),
      actorId: user.id,
    })
    return PostAdmissionPaymentsResponseDto.fromDomain(result)
  }

  @Get('payroll-runs')
  @RequirePermissions('finance-integrations.read')
  @ApiOperation({
    summary:
      'List approved payroll runs annotated with posted net, unposted delta, and superseded flags',
  })
  @ApiResponse({ status: 200, type: [PayrollRunIntegrationItemDto] })
  async getPayrollRuns(
    @Query() query: ListPayrollRunsQueryDto,
  ): Promise<PayrollRunIntegrationItemDto[]> {
    const items = await this.listPayrollRuns.execute({ year: query.year })
    return items.map((item) => PayrollRunIntegrationItemDto.fromDomain(item))
  }

  @Post('payroll-runs/post')
  @RequirePermissions('finance-integrations.post')
  @ApiOperation({
    summary:
      'Post approved payroll run delta across allocated funds (PAYROLL_IMPORT)',
  })
  @ApiResponse({ status: 201, type: PostPayrollRunResponseDto })
  async postPayroll(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PostPayrollRunRequestDto,
  ): Promise<PostPayrollRunResponseDto> {
    const result = await this.postPayrollRun.execute({
      payrollRunId: dto.payrollRunId,
      cashAccountId: dto.cashAccountId,
      transactionDate: parseAccountingDate(
        dto.transactionDate,
        this.timeZone(),
      ),
      allocations: dto.allocations.map((alloc) => ({
        fundId: alloc.fundId,
        amountCents: parseRupiahToCents(alloc.amount),
      })),
      recoveryAccountCode: dto.recoveryAccountCode,
      actorId: user.id,
    })
    return PostPayrollRunResponseDto.fromDomain(result)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
