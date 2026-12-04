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
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { CreateCashTransactionUseCase } from '../../application/use-cases/create-cash-transaction/create-cash-transaction.use-case.js'
import { GetCashTransactionUseCase } from '../../application/use-cases/get-cash-transaction/get-cash-transaction.use-case.js'
import { ListCashTransactionsUseCase } from '../../application/use-cases/list-cash-transactions/list-cash-transactions.use-case.js'
import { UpdateCashTransactionUseCase } from '../../application/use-cases/update-cash-transaction/update-cash-transaction.use-case.js'
import {
  CreateCashTransactionRequestDto,
  ListCashTransactionsQueryDto,
  UpdateCashTransactionRequestDto,
} from './dto/cash-transaction-request.dto.js'
import {
  CashTransactionListResponseDto,
  CashTransactionResponseDto,
} from './dto/cash-transaction-response.dto.js'

type CallerUser = AuthenticatedUser & { permissions?: string[] }

@ApiTags('Finance Cash Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-transactions')
export class CashTransactionController {
  constructor(
    private readonly listTransactions: ListCashTransactionsUseCase,
    private readonly getTransaction: GetCashTransactionUseCase,
    private readonly createTransaction: CreateCashTransactionUseCase,
    private readonly updateTransaction: UpdateCashTransactionUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-transactions.read')
  @ApiOperation({ summary: 'List daily cash transactions' })
  @ApiResponse({ status: 200, type: CashTransactionListResponseDto })
  async list(
    @Query() query: ListCashTransactionsQueryDto,
  ): Promise<CashTransactionListResponseDto> {
    const tz = this.timeZone()
    const result = await this.listTransactions.execute({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      direction: query.direction,
      status: query.status,
      cashAccountId: query.cashAccountId,
      fundId: query.fundId,
      categoryId: query.categoryId,
      search: query.search,
    })
    return CashTransactionListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('finance-transactions.read')
  @ApiOperation({ summary: 'Get a single cash transaction' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CashTransactionResponseDto> {
    return CashTransactionResponseDto.fromDomain(
      await this.getTransaction.execute(id),
    )
  }

  @Post()
  @RequirePermissions('finance-transactions.create')
  @ApiOperation({ summary: 'Create a daily cash inflow or outflow' })
  @ApiResponse({ status: 201, type: CashTransactionResponseDto })
  async create(
    @CurrentUser() user: CallerUser,
    @Body() dto: CreateCashTransactionRequestDto,
  ): Promise<CashTransactionResponseDto> {
    const perms = user.permissions ?? []
    const created = await this.createTransaction.execute({
      direction: dto.direction,
      transactionDate: parseAccountingDate(
        dto.transactionDate,
        this.timeZone(),
      ),
      cashAccountId: dto.cashAccountId,
      fundId: dto.fundId,
      categoryId: dto.categoryId,
      amountCents: parseRupiahToCents(dto.amount),
      description: dto.description,
      counterparty: dto.counterparty,
      submitImmediately: dto.submitImmediately,
      approveImmediately: dto.approveImmediately,
      confirmOverBudget: dto.confirmOverBudget,
      actorId: user.id,
      canApprove: perms.includes('finance-transactions.approve'),
      canSubmit: perms.includes('finance-transactions.submit'),
    })
    return CashTransactionResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-transactions.create')
  @ApiOperation({ summary: 'Update a DRAFT or REJECTED cash transaction' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCashTransactionRequestDto,
  ): Promise<CashTransactionResponseDto> {
    const updated = await this.updateTransaction.execute(id, {
      transactionDate: dto.transactionDate
        ? parseAccountingDate(dto.transactionDate, this.timeZone())
        : undefined,
      cashAccountId: dto.cashAccountId,
      fundId: dto.fundId,
      categoryId: dto.categoryId,
      amountCents:
        dto.amount !== undefined ? parseRupiahToCents(dto.amount) : undefined,
      description: dto.description,
      counterparty: dto.counterparty,
    })
    return CashTransactionResponseDto.fromDomain(updated)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
