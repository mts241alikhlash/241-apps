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
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { StudentBillListResponseDto } from '../../../bill/presentation/http/dto/bill-response.dto.js'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import {
  PaymentReceiptResponseDto,
  StudentPaymentListResponseDto,
} from '../../../payment/presentation/http/dto/payment-response.dto.js'
import { GetMeFinanceSummaryUseCase } from '../../application/use-cases/get-me-finance-summary/get-me-finance-summary.use-case.js'
import { GetMePaymentReceiptUseCase } from '../../application/use-cases/get-me-payment-receipt/get-me-payment-receipt.use-case.js'
import { GetMeSavingsUseCase } from '../../application/use-cases/get-me-savings/get-me-savings.use-case.js'
import { ListMeBillsUseCase } from '../../application/use-cases/list-me-bills/list-me-bills.use-case.js'
import { ListMePaymentsUseCase } from '../../application/use-cases/list-me-payments/list-me-payments.use-case.js'
import {
  MeBillsQueryDto,
  MePaymentsQueryDto,
  MeSavingsQueryDto,
} from './dto/me-finance-query.dto.js'
import {
  MeFinanceSummaryResponseDto,
  MeSavingsListResponseDto,
} from './dto/me-finance-response.dto.js'

@ApiTags('My Finance (Student Self-Service)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me/finance')
export class MeFinanceController {
  constructor(
    private readonly getSummaryUseCase: GetMeFinanceSummaryUseCase,
    private readonly listBillsUseCase: ListMeBillsUseCase,
    private readonly listPaymentsUseCase: ListMePaymentsUseCase,
    private readonly getReceiptUseCase: GetMePaymentReceiptUseCase,
    private readonly getSavingsUseCase: GetMeSavingsUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('summary')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({
    summary:
      'Get student self-service summary of unpaid bills, recent payments, and savings balance',
  })
  @ApiResponse({ status: 200, type: MeFinanceSummaryResponseDto })
  async getSummary(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MeFinanceSummaryResponseDto> {
    return MeFinanceSummaryResponseDto.fromDomain(
      await this.getSummaryUseCase.execute(user.id),
    )
  }

  @Get('bills')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({ summary: 'List own student bills with remaining balances' })
  @ApiResponse({ status: 200, type: StudentBillListResponseDto })
  async listBills(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MeBillsQueryDto,
  ): Promise<StudentBillListResponseDto> {
    return StudentBillListResponseDto.fromDomain(
      await this.listBillsUseCase.execute({
        payerUserId: user.id,
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        status: query.status,
        overdueOnly: query.overdueOnly,
        academicYearId: query.academicYearId,
      }),
    )
  }

  @Get('payments')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({ summary: 'List own bill payment history' })
  @ApiResponse({ status: 200, type: StudentPaymentListResponseDto })
  async listPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MePaymentsQueryDto,
  ): Promise<StudentPaymentListResponseDto> {
    const tz = this.timeZone()
    return StudentPaymentListResponseDto.fromDomain(
      await this.listPaymentsUseCase.execute({
        payerUserId: user.id,
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        fromDate: query.fromDate
          ? parseAccountingDate(query.fromDate, tz)
          : undefined,
        toDate: query.toDate
          ? parseAccountingDate(query.toDate, tz)
          : undefined,
        status: query.status,
      }),
    )
  }

  @Get('payments/:id/receipt')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({
    summary:
      'Get receipt for own payment (returns 404 if owned by another user)',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: PaymentReceiptResponseDto })
  async getPaymentReceipt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PaymentReceiptResponseDto> {
    return PaymentReceiptResponseDto.fromDomain(
      await this.getReceiptUseCase.execute(id, user.id),
    )
  }

  @Get('savings')
  @RequirePermissions('finance-savings.read-own')
  @ApiOperation({ summary: 'Get own savings balance and transaction history' })
  @ApiResponse({ status: 200, type: MeSavingsListResponseDto })
  async getSavings(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MeSavingsQueryDto,
  ): Promise<MeSavingsListResponseDto> {
    const tz = this.timeZone()
    return MeSavingsListResponseDto.fromDomain(
      await this.getSavingsUseCase.execute({
        userId: user.id,
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        type: query.type,
        status: query.status,
        fromDate: query.fromDate
          ? parseAccountingDate(query.fromDate, tz)
          : undefined,
        toDate: query.toDate
          ? parseAccountingDate(query.toDate, tz)
          : undefined,
      }),
    )
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
