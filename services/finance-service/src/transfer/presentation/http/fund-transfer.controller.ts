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
import { CreateFundTransferUseCase } from '../../application/use-cases/create-fund-transfer/create-fund-transfer.use-case.js'
import { ListFundTransfersUseCase } from '../../application/use-cases/list-fund-transfers/list-fund-transfers.use-case.js'
import { VoidFundTransferUseCase } from '../../application/use-cases/void-fund-transfer/void-fund-transfer.use-case.js'
import {
  CreateFundTransferRequestDto,
  ListTransfersQueryDto,
  VoidTransferRequestDto,
} from './dto/transfer-request.dto.js'
import {
  FundTransferListResponseDto,
  FundTransferResponseDto,
} from './dto/transfer-response.dto.js'

@ApiTags('Finance Fund Transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-fund-transfers')
export class FundTransferController {
  constructor(
    private readonly listTransfers: ListFundTransfersUseCase,
    private readonly createTransfer: CreateFundTransferUseCase,
    private readonly voidTransfer: VoidFundTransferUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-fund-transfers.read')
  @ApiOperation({ summary: 'List inter-fund transfers' })
  @ApiResponse({ status: 200, type: FundTransferListResponseDto })
  async list(
    @Query() query: ListTransfersQueryDto,
  ): Promise<FundTransferListResponseDto> {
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
    return FundTransferListResponseDto.fromDomain(result)
  }

  @Post()
  @RequirePermissions('finance-fund-transfers.manage')
  @ApiOperation({
    summary: 'Transfer or subsidize balance between operational funds',
  })
  @ApiResponse({ status: 201, type: FundTransferResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFundTransferRequestDto,
  ): Promise<FundTransferResponseDto> {
    const created = await this.createTransfer.execute({
      transferDate: parseAccountingDate(dto.transferDate, this.timeZone()),
      cashAccountId: dto.cashAccountId,
      fromFundId: dto.fromFundId,
      toFundId: dto.toFundId,
      amountCents: parseRupiahToCents(dto.amount),
      description: dto.description,
      actorId: user.id,
    })
    return FundTransferResponseDto.fromDomain(created)
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-fund-transfers.manage')
  @ApiOperation({ summary: 'Void a fund transfer via journal reversal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: FundTransferResponseDto })
  async void(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidTransferRequestDto,
  ): Promise<FundTransferResponseDto> {
    const voided = await this.voidTransfer.execute({
      id,
      voidReason: dto.voidReason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, this.timeZone())
        : undefined,
      actorId: user.id,
    })
    return FundTransferResponseDto.fromDomain(voided)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
