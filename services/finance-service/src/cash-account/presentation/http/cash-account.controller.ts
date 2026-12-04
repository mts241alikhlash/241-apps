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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CreateCashAccountUseCase } from '../../application/use-cases/create-cash-account/create-cash-account.use-case.js'
import { ListCashAccountsUseCase } from '../../application/use-cases/list-cash-accounts/list-cash-accounts.use-case.js'
import { SetCashAccountStatusUseCase } from '../../application/use-cases/set-cash-account-status/set-cash-account-status.use-case.js'
import { UpdateCashAccountUseCase } from '../../application/use-cases/update-cash-account/update-cash-account.use-case.js'
import {
  CashAccountResponseDto,
  CreateCashAccountRequestDto,
  ListCashAccountsQueryDto,
  SetCashAccountStatusRequestDto,
  UpdateCashAccountRequestDto,
} from './dto/cash-account.dto.js'

@ApiTags('Finance Cash Accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-cash-accounts')
export class CashAccountController {
  constructor(
    private readonly listCashAccounts: ListCashAccountsUseCase,
    private readonly createCashAccount: CreateCashAccountUseCase,
    private readonly updateCashAccount: UpdateCashAccountUseCase,
    private readonly setCashAccountStatus: SetCashAccountStatusUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-accounts.read')
  @ApiOperation({ summary: 'List cash and bank accounts with live balances' })
  @ApiResponse({ status: 200, type: [CashAccountResponseDto] })
  async list(
    @Query() query: ListCashAccountsQueryDto,
  ): Promise<CashAccountResponseDto[]> {
    const rows = await this.listCashAccounts.execute({
      type: query.type,
      isActive: query.isActive,
    })
    return rows.map((row) => CashAccountResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Create a cash or bank account' })
  @ApiResponse({ status: 201, type: CashAccountResponseDto })
  async create(
    @Body() dto: CreateCashAccountRequestDto,
  ): Promise<CashAccountResponseDto> {
    const created = await this.createCashAccount.execute({
      code: dto.code,
      name: dto.name,
      type: dto.type,
      bankName: dto.bankName,
      accountNumber: dto.accountNumber,
      accountHolder: dto.accountHolder,
      coaAccountId: dto.coaAccountId,
      isDefault: dto.isDefault,
      isActive: dto.isActive,
    })
    return CashAccountResponseDto.fromDomain(created)
  }

  @Patch(':id/status')
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Activate or deactivate a cash account' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashAccountResponseDto })
  async setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetCashAccountStatusRequestDto,
  ): Promise<CashAccountResponseDto> {
    const updated = await this.setCashAccountStatus.execute({
      id,
      isActive: dto.isActive,
    })
    return CashAccountResponseDto.fromDomain(updated)
  }

  @Patch(':id')
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Update a cash or bank account' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CashAccountResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCashAccountRequestDto,
  ): Promise<CashAccountResponseDto> {
    const updated = await this.updateCashAccount.execute(id, {
      code: dto.code,
      name: dto.name,
      type: dto.type,
      bankName: dto.bankName,
      accountNumber: dto.accountNumber,
      accountHolder: dto.accountHolder,
      isDefault: dto.isDefault,
      isActive: dto.isActive,
    })
    return CashAccountResponseDto.fromDomain(updated)
  }
}
