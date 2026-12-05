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
import { CreateFundUseCase } from '../../application/use-cases/create-fund/create-fund.use-case.js'
import { DeleteFundUseCase } from '../../application/use-cases/delete-fund/delete-fund.use-case.js'
import { ListFundsUseCase } from '../../application/use-cases/list-funds/list-funds.use-case.js'
import { SetFundStatusUseCase } from '../../application/use-cases/set-fund-status/set-fund-status.use-case.js'
import { UpdateFundUseCase } from '../../application/use-cases/update-fund/update-fund.use-case.js'
import {
  CreateFundRequestDto,
  FundResponseDto,
  ListFundsQueryDto,
  SetFundStatusRequestDto,
  UpdateFundRequestDto,
} from './dto/fund.dto.js'

@ApiTags('Finance Funds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-funds')
export class FundController {
  constructor(
    private readonly listFunds: ListFundsUseCase,
    private readonly createFund: CreateFundUseCase,
    private readonly updateFund: UpdateFundUseCase,
    private readonly setFundStatus: SetFundStatusUseCase,
    private readonly deleteFund: DeleteFundUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-funds.read')
  @ApiOperation({ summary: 'List funds with live cash balances' })
  @ApiResponse({ status: 200, type: [FundResponseDto] })
  async list(@Query() query: ListFundsQueryDto): Promise<FundResponseDto[]> {
    const rows = await this.listFunds.execute({
      isActive: query.isActive,
      kind: query.kind,
      restriction: query.restriction,
    })
    return rows.map((row) => FundResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Create an operational fund' })
  @ApiResponse({ status: 201, type: FundResponseDto })
  async create(@Body() dto: CreateFundRequestDto): Promise<FundResponseDto> {
    const created = await this.createFund.execute({
      code: dto.code,
      name: dto.name,
      restriction: dto.restriction,
      kind: dto.kind,
      description: dto.description,
      sortOrder: dto.sortOrder,
      isActive: dto.isActive,
    })
    return FundResponseDto.fromDomain(created)
  }

  @Patch(':id/status')
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Activate or deactivate a fund' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: FundResponseDto })
  async setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetFundStatusRequestDto,
  ): Promise<FundResponseDto> {
    const updated = await this.setFundStatus.execute({
      id,
      isActive: dto.isActive,
    })
    return FundResponseDto.fromDomain(updated)
  }

  @Patch(':id')
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Update a fund' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: FundResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFundRequestDto,
  ): Promise<FundResponseDto> {
    const updated = await this.updateFund.execute(id, {
      code: dto.code,
      name: dto.name,
      restriction: dto.restriction,
      kind: dto.kind,
      description: dto.description,
      sortOrder: dto.sortOrder,
      isActive: dto.isActive,
    })
    return FundResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('finance-funds.manage')
  @ApiOperation({ summary: 'Delete an unused non-system fund' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Fund deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.deleteFund.execute(id)
  }
}
