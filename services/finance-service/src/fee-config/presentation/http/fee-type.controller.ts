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
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { CreateFeeTypeUseCase } from '../../application/use-cases/create-fee-type/create-fee-type.use-case.js'
import { ListFeeTypesUseCase } from '../../application/use-cases/list-fee-types/list-fee-types.use-case.js'
import { UpdateFeeTypeUseCase } from '../../application/use-cases/update-fee-type/update-fee-type.use-case.js'
import {
  CreateFeeTypeRequestDto,
  FeeTypeResponseDto,
  ListFeeTypesQueryDto,
  UpdateFeeTypeRequestDto,
} from './dto/fee-type.dto.js'

@ApiTags('Finance Fee Configs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-fee-configs/types')
export class FeeTypeController {
  constructor(
    private readonly listFeeTypes: ListFeeTypesUseCase,
    private readonly createFeeType: CreateFeeTypeUseCase,
    private readonly updateFeeType: UpdateFeeTypeUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-fee-configs.read')
  @ApiOperation({ summary: 'List student/applicant fee types' })
  @ApiResponse({ status: 200, type: [FeeTypeResponseDto] })
  async list(
    @Query() query: ListFeeTypesQueryDto,
  ): Promise<FeeTypeResponseDto[]> {
    const rows = await this.listFeeTypes.execute({
      isActive: query.isActive,
      fundId: query.fundId,
      billingCycle: query.billingCycle,
      search: query.search,
    })
    return rows.map((row) => FeeTypeResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Create a fee type' })
  @ApiResponse({ status: 201, type: FeeTypeResponseDto })
  async create(
    @Body() dto: CreateFeeTypeRequestDto,
  ): Promise<FeeTypeResponseDto> {
    const created = await this.createFeeType.execute({
      code: dto.code,
      name: dto.name,
      fundId: dto.fundId,
      categoryId: dto.categoryId,
      receivableCoaId: dto.receivableCoaId,
      revenueCoaId: dto.revenueCoaId,
      billingCycle: dto.billingCycle,
      defaultAmountCents: parseRupiahToCents(dto.defaultAmount),
      isActive: dto.isActive,
    })
    return FeeTypeResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Update a fee type' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: FeeTypeResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFeeTypeRequestDto,
  ): Promise<FeeTypeResponseDto> {
    const updated = await this.updateFeeType.execute(id, {
      code: dto.code,
      name: dto.name,
      fundId: dto.fundId,
      categoryId: dto.categoryId,
      receivableCoaId: dto.receivableCoaId,
      revenueCoaId: dto.revenueCoaId,
      billingCycle: dto.billingCycle,
      defaultAmountCents:
        dto.defaultAmount !== undefined
          ? parseRupiahToCents(dto.defaultAmount)
          : undefined,
      isActive: dto.isActive,
    })
    return FeeTypeResponseDto.fromDomain(updated)
  }
}
