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
import { DepositSavingsUseCase } from '../../application/use-cases/deposit-savings/deposit-savings.use-case.js'
import { ListSavingsAccountsUseCase } from '../../application/use-cases/list-savings-accounts/list-savings-accounts.use-case.js'
import { ListStudentSavingsTransactionsUseCase } from '../../application/use-cases/list-student-savings-transactions/list-student-savings-transactions.use-case.js'
import { VoidSavingsTransactionUseCase } from '../../application/use-cases/void-savings-transaction/void-savings-transaction.use-case.js'
import { WithdrawSavingsUseCase } from '../../application/use-cases/withdraw-savings/withdraw-savings.use-case.js'
import {
  DepositSavingsRequestDto,
  ListSavingsAccountsQueryDto,
  ListSavingsTransactionsQueryDto,
  VoidSavingsTransactionRequestDto,
  WithdrawSavingsRequestDto,
} from './dto/savings-request.dto.js'
import {
  StudentSavingsAccountListResponseDto,
  StudentSavingsTransactionListResponseDto,
  StudentSavingsTransactionResponseDto,
} from './dto/savings-response.dto.js'

@ApiTags('Finance Savings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-savings')
export class SavingsController {
  constructor(
    private readonly listAccountsUseCase: ListSavingsAccountsUseCase,
    private readonly listTransactionsUseCase: ListStudentSavingsTransactionsUseCase,
    private readonly depositUseCase: DepositSavingsUseCase,
    private readonly withdrawUseCase: WithdrawSavingsUseCase,
    private readonly voidUseCase: VoidSavingsTransactionUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-savings.read')
  @ApiOperation({ summary: 'List student savings accounts with balances' })
  @ApiResponse({ status: 200, type: StudentSavingsAccountListResponseDto })
  async listAccounts(
    @Query() query: ListSavingsAccountsQueryDto,
  ): Promise<StudentSavingsAccountListResponseDto> {
    return StudentSavingsAccountListResponseDto.fromDomain(
      await this.listAccountsUseCase.execute({
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        search: query.search,
        isActive: query.isActive,
      }),
    )
  }

  @Get(':userId/transactions')
  @RequirePermissions('finance-savings.read')
  @ApiOperation({
    summary: 'List savings transactions and running balance for a student',
  })
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentSavingsTransactionListResponseDto })
  async listTransactions(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: ListSavingsTransactionsQueryDto,
  ): Promise<StudentSavingsTransactionListResponseDto> {
    const tz = this.timeZone()
    return StudentSavingsTransactionListResponseDto.fromDomain(
      await this.listTransactionsUseCase.execute({
        userId,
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

  @Post('deposit')
  @RequirePermissions('finance-savings.transact')
  @ApiOperation({
    summary:
      'Deposit or record opening balance into student savings (TAB-YYYYMM-NNNN)',
  })
  @ApiResponse({ status: 201, type: StudentSavingsTransactionResponseDto })
  async deposit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DepositSavingsRequestDto,
  ): Promise<StudentSavingsTransactionResponseDto> {
    const created = await this.depositUseCase.execute({
      userId: dto.userId,
      transactionDate: parseAccountingDate(
        dto.transactionDate,
        this.timeZone(),
      ),
      cashAccountId: dto.cashAccountId,
      amountCents: parseRupiahToCents(dto.amount),
      isOpeningBalance: dto.isOpeningBalance,
      note: dto.note,
      actorId: user.id,
    })
    return StudentSavingsTransactionResponseDto.fromDomain(created)
  }

  @Post('withdraw')
  @RequirePermissions('finance-savings.transact')
  @ApiOperation({
    summary:
      'Withdraw from student savings with atomic row & cash pool balance checks',
  })
  @ApiResponse({ status: 201, type: StudentSavingsTransactionResponseDto })
  async withdraw(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: WithdrawSavingsRequestDto,
  ): Promise<StudentSavingsTransactionResponseDto> {
    const created = await this.withdrawUseCase.execute({
      userId: dto.userId,
      transactionDate: parseAccountingDate(
        dto.transactionDate,
        this.timeZone(),
      ),
      cashAccountId: dto.cashAccountId,
      amountCents: parseRupiahToCents(dto.amount),
      note: dto.note,
      actorId: user.id,
    })
    return StudentSavingsTransactionResponseDto.fromDomain(created)
  }

  @Post('transactions/:id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-savings.void')
  @ApiOperation({
    summary:
      'Void a savings transaction, reverse its journal, and recalculate running balances',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentSavingsTransactionResponseDto })
  async voidTransaction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidSavingsTransactionRequestDto,
  ): Promise<StudentSavingsTransactionResponseDto> {
    const tz = this.timeZone()
    const voided = await this.voidUseCase.execute({
      id,
      voidReason: dto.voidReason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, tz)
        : undefined,
      actorId: user.id,
    })
    return StudentSavingsTransactionResponseDto.fromDomain(voided)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
