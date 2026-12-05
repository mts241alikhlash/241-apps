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
import { CreateConcessionUseCase } from '../../application/use-cases/create-concession/create-concession.use-case.js'
import { ListConcessionsUseCase } from '../../application/use-cases/list-concessions/list-concessions.use-case.js'
import { UpdateConcessionUseCase } from '../../application/use-cases/update-concession/update-concession.use-case.js'
import {
  CreateStudentFeeConcessionRequestDto,
  ListStudentFeeConcessionsQueryDto,
  StudentFeeConcessionResponseDto,
  UpdateStudentFeeConcessionRequestDto,
} from './dto/concession.dto.js'

@ApiTags('Finance Fee Configs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-fee-configs/concessions')
export class StudentFeeConcessionController {
  constructor(
    private readonly listConcessions: ListConcessionsUseCase,
    private readonly createConcession: CreateConcessionUseCase,
    private readonly updateConcession: UpdateConcessionUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-fee-configs.read')
  @ApiOperation({ summary: 'List recurring student fee concessions' })
  @ApiResponse({ status: 200, type: [StudentFeeConcessionResponseDto] })
  async list(
    @Query() query: ListStudentFeeConcessionsQueryDto,
  ): Promise<StudentFeeConcessionResponseDto[]> {
    const rows = await this.listConcessions.execute({
      userId: query.userId,
      feeTypeId: query.feeTypeId,
      isActive: query.isActive,
    })
    return rows.map((row) => StudentFeeConcessionResponseDto.fromDomain(row))
  }

  @Post()
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Create a recurring student fee concession' })
  @ApiResponse({ status: 201, type: StudentFeeConcessionResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStudentFeeConcessionRequestDto,
  ): Promise<StudentFeeConcessionResponseDto> {
    const tz = this.timeZone()
    const created = await this.createConcession.execute({
      userId: dto.userId,
      feeTypeId: dto.feeTypeId,
      discountType: dto.discountType,
      discountValueCents: parseRupiahToCents(dto.discountValue),
      effectiveFrom: parseAccountingDate(dto.effectiveFrom, tz),
      effectiveTo:
        dto.effectiveTo !== undefined && dto.effectiveTo !== null
          ? parseAccountingDate(dto.effectiveTo, tz)
          : null,
      reason: dto.reason,
      isActive: dto.isActive,
      actorId: user.id,
    })
    return StudentFeeConcessionResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-fee-configs.manage')
  @ApiOperation({ summary: 'Update a recurring student fee concession' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentFeeConcessionResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentFeeConcessionRequestDto,
  ): Promise<StudentFeeConcessionResponseDto> {
    const tz = this.timeZone()
    const updated = await this.updateConcession.execute(id, {
      discountType: dto.discountType,
      discountValueCents:
        dto.discountValue !== undefined
          ? parseRupiahToCents(dto.discountValue)
          : undefined,
      effectiveFrom:
        dto.effectiveFrom !== undefined
          ? parseAccountingDate(dto.effectiveFrom, tz)
          : undefined,
      effectiveTo:
        dto.effectiveTo === undefined
          ? undefined
          : dto.effectiveTo === null
            ? null
            : parseAccountingDate(dto.effectiveTo, tz),
      reason: dto.reason,
      isActive: dto.isActive,
      actorId: user.id,
    })
    return StudentFeeConcessionResponseDto.fromDomain(updated)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
