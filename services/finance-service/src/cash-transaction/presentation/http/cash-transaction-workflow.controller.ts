import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { ApproveCashTransactionUseCase } from '../../application/use-cases/approve-cash-transaction/approve-cash-transaction.use-case.js'
import { RejectCashTransactionUseCase } from '../../application/use-cases/reject-cash-transaction/reject-cash-transaction.use-case.js'
import { SubmitCashTransactionUseCase } from '../../application/use-cases/submit-cash-transaction/submit-cash-transaction.use-case.js'
import { VoidCashTransactionUseCase } from '../../application/use-cases/void-cash-transaction/void-cash-transaction.use-case.js'
import {
  ApproveCashTransactionRequestDto,
  RejectCashTransactionRequestDto,
  VoidCashTransactionRequestDto,
} from './dto/cash-transaction-request.dto.js'
import { CashTransactionResponseDto } from './dto/cash-transaction-response.dto.js'

@ApiTags('Finance Cash Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-transactions')
export class CashTransactionWorkflowController {
  constructor(
    private readonly submitTransaction: SubmitCashTransactionUseCase,
    private readonly approveTransaction: ApproveCashTransactionUseCase,
    private readonly rejectTransaction: RejectCashTransactionUseCase,
    private readonly voidTransaction: VoidCashTransactionUseCase,
    private readonly config: ConfigService,
  ) {}

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-transactions.submit')
  @ApiOperation({ summary: 'Submit a draft outflow for approval' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CashTransactionResponseDto> {
    return CashTransactionResponseDto.fromDomain(
      await this.submitTransaction.execute({ id, actorId: user.id }),
    )
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-transactions.approve')
  @ApiOperation({ summary: 'Approve a pending cash outflow and post journal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto?: ApproveCashTransactionRequestDto,
  ): Promise<CashTransactionResponseDto> {
    return CashTransactionResponseDto.fromDomain(
      await this.approveTransaction.execute({
        id,
        actorId: user.id,
        confirmOverBudget: dto?.confirmOverBudget,
      }),
    )
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-transactions.approve')
  @ApiOperation({ summary: 'Reject a pending cash outflow' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectCashTransactionRequestDto,
  ): Promise<CashTransactionResponseDto> {
    return CashTransactionResponseDto.fromDomain(
      await this.rejectTransaction.execute({
        id,
        rejectionReason: dto.rejectionReason,
        actorId: user.id,
      }),
    )
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-transactions.void')
  @ApiOperation({ summary: 'Void an approved cash transaction via reversal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async void(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidCashTransactionRequestDto,
  ): Promise<CashTransactionResponseDto> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return CashTransactionResponseDto.fromDomain(
      await this.voidTransaction.execute({
        id,
        voidReason: dto.voidReason,
        reversalDate: dto.reversalDate
          ? parseAccountingDate(dto.reversalDate, timeZone)
          : undefined,
        actorId: user.id,
      }),
    )
  }
}
