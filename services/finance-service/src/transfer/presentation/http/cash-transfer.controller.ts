import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
import { CreateCashTransferUseCase } from '../../application/use-cases/create-cash-transfer/create-cash-transfer.use-case.js'
import { ListCashTransfersUseCase } from '../../application/use-cases/list-cash-transfers/list-cash-transfers.use-case.js'
import { VoidCashTransferUseCase } from '../../application/use-cases/void-cash-transfer/void-cash-transfer.use-case.js'
import {
  CreateCashTransferRequestDto,
  ListTransfersQueryDto,
  VoidTransferRequestDto,
} from './dto/transfer-request.dto.js'
import {
  CashTransferListResponseDto,
  CashTransferResponseDto,
} from './dto/transfer-response.dto.js'

@ApiTags('Finance Cash Transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-cash-transfers')
export class CashTransferController {
  constructor(
    private readonly listTransfers: ListCashTransfersUseCase,
    private readonly createTransfer: CreateCashTransferUseCase,
    private readonly voidTransfer: VoidCashTransferUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-transactions.read')
  @ApiOperation({ summary: 'List cash transfers between cash accounts' })
  @ApiResponse({ status: 200, type: CashTransferListResponseDto })
  async list(
    @Query() query: ListTransfersQueryDto,
  ): Promise<CashTransferListResponseDto> {
    const tz = this.timeZone()
    const result = await this.listTransfers.execute({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      status: query.status,
      cashAccountId: query.cashAccountId,
      fundId: query.fundId,
    })
    return CashTransferListResponseDto.fromDomain(result)
  }

  @Post()
  @RequirePermissions('finance-transactions.approve')
  @ApiOperation({ summary: 'Transfer cash between two cash accounts' })
  @ApiResponse({ status: 201, type: CashTransferResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCashTransferRequestDto,
  ): Promise<CashTransferResponseDto> {
    const created = await this.createTransfer.execute({
      transferDate: parseAccountingDate(dto.transferDate, this.timeZone()),
      fromCashAccountId: dto.fromCashAccountId,
      toCashAccountId: dto.toCashAccountId,
      fundId: dto.fundId,
      amountCents: parseRupiahToCents(dto.amount),
      description: dto.description,
      actorId: user.id,
    })
    return CashTransferResponseDto.fromDomain(created)
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-transactions.void')
  @ApiOperation({ summary: 'Void a cash transfer via journal reversal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransferResponseDto })
  async void(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidTransferRequestDto,
  ): Promise<CashTransferResponseDto> {
    const voided = await this.voidTransfer.execute({
      id,
      voidReason: dto.voidReason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, this.timeZone())
        : undefined,
      actorId: user.id,
    })
    return CashTransferResponseDto.fromDomain(voided)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
