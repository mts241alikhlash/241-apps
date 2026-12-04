import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { CreateAccountUseCase } from '../../application/use-cases/create-account/create-account.use-case.js'
import { DeleteAccountUseCase } from '../../application/use-cases/delete-account/delete-account.use-case.js'
import { ListAccountsUseCase } from '../../application/use-cases/list-accounts/list-accounts.use-case.js'
import { SetAccountStatusUseCase } from '../../application/use-cases/set-account-status/set-account-status.use-case.js'
import { UpdateAccountUseCase } from '../../application/use-cases/update-account/update-account.use-case.js'
import {
  AccountResponseDto,
  CreateAccountRequestDto,
  ListAccountsQueryDto,
  SetAccountStatusRequestDto,
  UpdateAccountRequestDto,
} from './dto/account.dto.js'

@ApiTags('Finance Accounts (COA)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-accounts')
export class AccountController {
  constructor(
    private readonly listAccounts: ListAccountsUseCase,
    private readonly createAccount: CreateAccountUseCase,
    private readonly updateAccount: UpdateAccountUseCase,
    private readonly setAccountStatus: SetAccountStatusUseCase,
    private readonly deleteAccount: DeleteAccountUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-accounts.read')
  @ApiOperation({ summary: 'List chart of accounts' })
  @ApiResponse({ status: 200, type: [AccountResponseDto] })
  async list(
    @Query() query: ListAccountsQueryDto,
  ): Promise<AccountResponseDto[]> {
    const rows = await this.listAccounts.execute({
      type: query.type,
      isPosting: query.isPosting,
      isActive: query.isActive,
      search: query.search,
    })
    return rows.map((row) => AccountResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Create a chart of account entry' })
  @ApiResponse({ status: 201, type: AccountResponseDto })
  async create(
    @Body() dto: CreateAccountRequestDto,
  ): Promise<AccountResponseDto> {
    const created = await this.createAccount.execute({
      code: dto.code,
      name: dto.name,
      type: dto.type,
      normalBalance: dto.normalBalance,
      restriction: dto.restriction,
      parentId: dto.parentId,
      isPosting: dto.isPosting,
      isActive: dto.isActive,
    })
    return AccountResponseDto.fromDomain(created)
  }

  @Patch(':id/status')
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Activate or deactivate an account' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  async setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetAccountStatusRequestDto,
  ): Promise<AccountResponseDto> {
    const updated = await this.setAccountStatus.execute({
      id,
      isActive: dto.isActive,
    })
    return AccountResponseDto.fromDomain(updated)
  }

  @Patch(':id')
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Update a chart of account entry' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAccountRequestDto,
  ): Promise<AccountResponseDto> {
    const updated = await this.updateAccount.execute(id, {
      code: dto.code,
      name: dto.name,
      type: dto.type,
      normalBalance: dto.normalBalance,
      restriction: dto.restriction,
      parentId: dto.parentId,
      isPosting: dto.isPosting,
      isActive: dto.isActive,
    })
    return AccountResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('finance-accounts.manage')
  @ApiOperation({ summary: 'Delete an unused non-system account' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Account deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.deleteAccount.execute(id)
  }
}
