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
import { CreateFeePackageUseCase } from '../../application/use-cases/create-fee-package/create-fee-package.use-case.js'
import { ListFeePackagesUseCase } from '../../application/use-cases/list-fee-packages/list-fee-packages.use-case.js'
import { UpdateFeePackageUseCase } from '../../application/use-cases/update-fee-package/update-fee-package.use-case.js'
import {
  CreateFeePackageRequestDto,
  FeePackageResponseDto,
  ListFeePackagesQueryDto,
  UpdateFeePackageRequestDto,
} from './dto/fee-package.dto.js'

@ApiTags('Finance Fee Configs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-fee-configs/packages')
export class FeePackageController {
  constructor(
    private readonly listFeePackages: ListFeePackagesUseCase,
    private readonly createFeePackage: CreateFeePackageUseCase,
    private readonly updateFeePackage: UpdateFeePackageUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-fee-configs.read')
  @ApiOperation({ summary: 'List multi-semester fee packages' })
  @ApiResponse({ status: 200, type: [FeePackageResponseDto] })
  async list(
    @Query() query: ListFeePackagesQueryDto,
  ): Promise<FeePackageResponseDto[]> {
    const rows = await this.listFeePackages.execute({
      isActive: query.isActive,
      search: query.search,
    })
    return rows.map((row) => FeePackageResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Create a fee package' })
  @ApiResponse({ status: 201, type: FeePackageResponseDto })
  async create(
    @Body() dto: CreateFeePackageRequestDto,
  ): Promise<FeePackageResponseDto> {
    const created = await this.createFeePackage.execute({
      code: dto.code,
      name: dto.name,
      description: dto.description,
      maxInstallmentSemesters: dto.maxInstallmentSemesters,
      isActive: dto.isActive,
      items: dto.items.map((item) => ({
        feeTypeId: item.feeTypeId,
        amountCents: parseRupiahToCents(item.amount),
        sortOrder: item.sortOrder,
      })),
    })
    return FeePackageResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Update a fee package' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: FeePackageResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFeePackageRequestDto,
  ): Promise<FeePackageResponseDto> {
    const updated = await this.updateFeePackage.execute(id, {
      code: dto.code,
      name: dto.name,
      description: dto.description,
      maxInstallmentSemesters: dto.maxInstallmentSemesters,
      isActive: dto.isActive,
      items: dto.items?.map((item) => ({
        feeTypeId: item.feeTypeId,
        amountCents: parseRupiahToCents(item.amount),
        sortOrder: item.sortOrder,
      })),
    })
    return FeePackageResponseDto.fromDomain(updated)
  }
}
