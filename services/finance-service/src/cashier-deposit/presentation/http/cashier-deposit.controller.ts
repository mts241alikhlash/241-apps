import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { CreateCashierDepositUseCase } from '../../application/use-cases/create-cashier-deposit/create-cashier-deposit.use-case.js'
import { GetCashierDepositUseCase } from '../../application/use-cases/get-cashier-deposit/get-cashier-deposit.use-case.js'
import { ListCashierDepositsUseCase } from '../../application/use-cases/list-cashier-deposits/list-cashier-deposits.use-case.js'
import { ListUnremittedPaymentsUseCase } from '../../application/use-cases/list-unremitted-payments/list-unremitted-payments.use-case.js'
import { ReceiveCashierDepositUseCase } from '../../application/use-cases/receive-cashier-deposit/receive-cashier-deposit.use-case.js'
import { RejectCashierDepositUseCase } from '../../application/use-cases/reject-cashier-deposit/reject-cashier-deposit.use-case.js'
import { SubmitCashierDepositUseCase } from '../../application/use-cases/submit-cashier-deposit/submit-cashier-deposit.use-case.js'
import { UpdateCashierDepositUseCase } from '../../application/use-cases/update-cashier-deposit/update-cashier-deposit.use-case.js'
import {
  CreateCashierDepositRequestDto,
  ListCashierDepositsQueryDto,
  ListUnremittedPaymentsQueryDto,
  RejectCashierDepositRequestDto,
  UpdateCashierDepositRequestDto,
} from './dto/cashier-deposit-request.dto.js'
import {
  CashierDepositDetailResponseDto,
  CashierDepositListResponseDto,
  CashierDepositResponseDto,
  UnremittedCashReceiptResponseDto,
} from './dto/cashier-deposit-response.dto.js'

@ApiTags('Finance Cashier Deposits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-payments/deposits')
export class CashierDepositController {
  constructor(
    private readonly listUnremitted: ListUnremittedPaymentsUseCase,
    private readonly listDeposits: ListCashierDepositsUseCase,
    private readonly getDeposit: GetCashierDepositUseCase,
    private readonly createDeposit: CreateCashierDepositUseCase,
    private readonly updateDeposit: UpdateCashierDepositUseCase,
    private readonly submitDeposit: SubmitCashierDepositUseCase,
    private readonly receiveDeposit: ReceiveCashierDepositUseCase,
    private readonly rejectDeposit: RejectCashierDepositUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('unremitted')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({
    summary:
      'List unremitted cash receipts across bill payments, savings deposits, and cash inflows',
  })
  @ApiResponse({ status: 200, type: [UnremittedCashReceiptResponseDto] })
  async unremitted(
    @Query() query: ListUnremittedPaymentsQueryDto,
  ): Promise<UnremittedCashReceiptResponseDto[]> {
    const tz = this.timeZone()
    const rows = await this.listUnremitted.execute({
      sourceType: query.sourceType,
      receivedBy: query.receivedBy,
      cashAccountId: query.cashAccountId,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      search: query.search,
    })
    return rows.map((row) => UnremittedCashReceiptResponseDto.fromDomain(row))
  }

  @Get()
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'List cashier cash handover deposit batches' })
  @ApiResponse({ status: 200, type: CashierDepositListResponseDto })
  async list(
    @Query() query: ListCashierDepositsQueryDto,
  ): Promise<CashierDepositListResponseDto> {
    const tz = this.timeZone()
    const result = await this.listDeposits.execute({
      page: query.page,
      limit: query.limit,
      status: query.status,
      submittedBy: query.submittedBy,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      search: query.search,
    })
    return CashierDepositListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({
    summary: 'Get cashier deposit detail with school letterhead for printing',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashierDepositDetailResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CashierDepositDetailResponseDto> {
    return CashierDepositDetailResponseDto.fromDomain(
      await this.getDeposit.execute(id),
    )
  }

  @Post()
  @RequirePermissions('finance-payments.create')
  @ApiOperation({ summary: 'Create DRAFT cashier deposit batch' })
  @ApiResponse({ status: 201, type: CashierDepositResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCashierDepositRequestDto,
  ): Promise<CashierDepositResponseDto> {
    const tz = this.timeZone()
    const created = await this.createDeposit.execute({
      depositDate: parseAccountingDate(dto.depositDate, tz),
      items: dto.items,
      note: dto.note,
      actorId: user.id,
    })
    return CashierDepositResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-payments.create')
  @ApiOperation({ summary: 'Update DRAFT or REJECTED cashier deposit batch' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashierDepositResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCashierDepositRequestDto,
  ): Promise<CashierDepositResponseDto> {
    const tz = this.timeZone()
    const updated = await this.updateDeposit.execute({
      id,
      depositDate: parseAccountingDate(dto.depositDate, tz),
      items: dto.items,
      note: dto.note,
      actorId: user.id,
    })
    return CashierDepositResponseDto.fromDomain(updated)
  }

  @Post(':id/submit')
  @RequirePermissions('finance-payments.create')
  @ApiOperation({ summary: 'Submit DRAFT cashier deposit to treasurer' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: CashierDepositResponseDto })
  async submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CashierDepositResponseDto> {
    const submitted = await this.submitDeposit.execute({
      id,
      actorId: user.id,
    })
    return CashierDepositResponseDto.fromDomain(submitted)
  }

  @Post(':id/receive')
  @RequirePermissions('finance-transactions.approve')
  @ApiOperation({ summary: 'Confirm physical cash receipt by treasurer' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: CashierDepositResponseDto })
  async receive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CashierDepositResponseDto> {
    const received = await this.receiveDeposit.execute({
      id,
      actorId: user.id,
    })
    return CashierDepositResponseDto.fromDomain(received)
  }

  @Post(':id/reject')
  @RequirePermissions('finance-transactions.approve')
  @ApiOperation({
    summary: 'Reject SUBMITTED cashier deposit and release attached receipts',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: CashierDepositResponseDto })
  async reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectCashierDepositRequestDto,
  ): Promise<CashierDepositResponseDto> {
    const rejected = await this.rejectDeposit.execute({
      id,
      rejectionReason: dto.rejectionReason,
      actorId: user.id,
    })
    return CashierDepositResponseDto.fromDomain(rejected)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
