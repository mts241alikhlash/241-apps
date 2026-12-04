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
import { CreateTransactionCategoryUseCase } from '../../application/use-cases/create-transaction-category/create-transaction-category.use-case.js'
import { ListTransactionCategoriesUseCase } from '../../application/use-cases/list-transaction-categories/list-transaction-categories.use-case.js'
import { SetTransactionCategoryStatusUseCase } from '../../application/use-cases/set-transaction-category-status/set-transaction-category-status.use-case.js'
import { UpdateTransactionCategoryUseCase } from '../../application/use-cases/update-transaction-category/update-transaction-category.use-case.js'
import {
  CreateTransactionCategoryRequestDto,
  ListTransactionCategoriesQueryDto,
  SetTransactionCategoryStatusRequestDto,
  TransactionCategoryResponseDto,
  UpdateTransactionCategoryRequestDto,
} from './dto/transaction-category.dto.js'

@ApiTags('Finance Funds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-funds/:fundId/categories')
export class TransactionCategoryController {
  constructor(
    private readonly listCategories: ListTransactionCategoriesUseCase,
    private readonly createCategory: CreateTransactionCategoryUseCase,
    private readonly updateCategory: UpdateTransactionCategoryUseCase,
    private readonly setCategoryStatus: SetTransactionCategoryStatusUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-funds.read')
  @ApiOperation({ summary: 'List transaction categories for a fund' })
  @ApiParam({ name: 'fundId', format: 'uuid' })
  @ApiResponse({ status: 200, type: [TransactionCategoryResponseDto] })
  async list(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @Query() query: ListTransactionCategoriesQueryDto,
  ): Promise<TransactionCategoryResponseDto[]> {
    const rows = await this.listCategories.execute({
      fundId,
      direction: query.direction,
      scope: query.scope,
      isActive: query.isActive,
    })
    return rows.map((row) => TransactionCategoryResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Create a transaction category inside a fund' })
  @ApiParam({ name: 'fundId', format: 'uuid' })
  @ApiResponse({ status: 201, type: TransactionCategoryResponseDto })
  async create(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @Body() dto: CreateTransactionCategoryRequestDto,
  ): Promise<TransactionCategoryResponseDto> {
    const created = await this.createCategory.execute({
      fundId,
      code: dto.code,
      name: dto.name,
      direction: dto.direction,
      scope: dto.scope,
      coaAccountId: dto.coaAccountId,
      isActive: dto.isActive,
    })
    return TransactionCategoryResponseDto.fromDomain(created)
  }

  @Patch(':categoryId/status')
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Activate or deactivate a transaction category' })
  @ApiParam({ name: 'fundId', format: 'uuid' })
  @ApiParam({ name: 'categoryId', format: 'uuid' })
  @ApiResponse({ status: 200, type: TransactionCategoryResponseDto })
  async setStatus(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: SetTransactionCategoryStatusRequestDto,
  ): Promise<TransactionCategoryResponseDto> {
    const updated = await this.setCategoryStatus.execute({
      fundId,
      categoryId,
      isActive: dto.isActive,
    })
    return TransactionCategoryResponseDto.fromDomain(updated)
  }

  @Patch(':categoryId')
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Update a transaction category' })
  @ApiParam({ name: 'fundId', format: 'uuid' })
  @ApiParam({ name: 'categoryId', format: 'uuid' })
  @ApiResponse({ status: 200, type: TransactionCategoryResponseDto })
  async update(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: UpdateTransactionCategoryRequestDto,
  ): Promise<TransactionCategoryResponseDto> {
    const updated = await this.updateCategory.execute({
      fundId,
      categoryId,
      code: dto.code,
      name: dto.name,
      direction: dto.direction,
      scope: dto.scope,
      coaAccountId: dto.coaAccountId,
      isActive: dto.isActive,
    })
    return TransactionCategoryResponseDto.fromDomain(updated)
  }
}
