import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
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
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { CreatePaymentUseCase } from '../../application/use-cases/create-payment/create-payment.use-case.js'
import { GetPaymentReceiptUseCase } from '../../application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'
import { GetPaymentUseCase } from '../../application/use-cases/get-payment/get-payment.use-case.js'
import { ListPaymentsUseCase } from '../../application/use-cases/list-payments/list-payments.use-case.js'
import {
  CreatePaymentRequestDto,
  ListPaymentsQueryDto,
} from './dto/payment-request.dto.js'
import {
  PaymentReceiptResponseDto,
  StudentPaymentListResponseDto,
  StudentPaymentResponseDto,
} from './dto/payment-response.dto.js'

@ApiTags('Finance Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-payments')
export class PaymentController {
  constructor(
    private readonly listPayments: ListPaymentsUseCase,
    private readonly getPayment: GetPaymentUseCase,
    private readonly getPaymentReceipt: GetPaymentReceiptUseCase,
    private readonly createPayment: CreatePaymentUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'List student and applicant payments' })
  @ApiResponse({ status: 200, type: StudentPaymentListResponseDto })
  async list(
    @Query() query: ListPaymentsQueryDto,
  ): Promise<StudentPaymentListResponseDto> {
    const tz = this.timeZone()
    const result = await this.listPayments.execute({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      payerUserId: query.payerUserId,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      cashAccountId: query.cashAccountId,
      status: query.status,
    })
    return StudentPaymentListResponseDto.fromDomain(result)
  }

  @Get(':id/receipt')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({
    summary: 'Get payment receipt payload with school letterhead and balances',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: PaymentReceiptResponseDto })
  async getReceipt(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PaymentReceiptResponseDto> {
    return PaymentReceiptResponseDto.fromDomain(
      await this.getPaymentReceipt.execute(id),
    )
  }

  @Get(':id')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'Get a single payment with allocations and proof' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentPaymentResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StudentPaymentResponseDto> {
    return StudentPaymentResponseDto.fromDomain(
      await this.getPayment.execute(id),
    )
  }

  @Post()
  @RequirePermissions('finance-payments.create')
  @ApiOperation({
    summary: 'Record counter multi-item bill payment and post BILL_PAYMENT',
  })
  @ApiResponse({ status: 201, type: StudentPaymentResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentRequestDto,
  ): Promise<StudentPaymentResponseDto> {
    const tz = this.timeZone()
    const created = await this.createPayment.execute({
      payerUserId: dto.payerUserId,
      paymentDate: parseAccountingDate(dto.paymentDate, tz),
      cashAccountId: dto.cashAccountId,
      paymentMethod: dto.paymentMethod,
      allocations: dto.allocations.map((alloc) => ({
        billId: alloc.billId,
        billItemId: alloc.billItemId,
        amountCents: parseRupiahToCents(alloc.amount),
      })),
      note: dto.note,
      actorId: user.id,
    })
    return StudentPaymentResponseDto.fromDomain(created)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
