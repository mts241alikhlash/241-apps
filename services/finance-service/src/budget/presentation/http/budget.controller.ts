import {
  Body,
  Controller,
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
import { ApproveBudgetPlanUseCase } from '../../application/use-cases/approve-budget-plan/approve-budget-plan.use-case.js'
import { CreateBudgetPlanUseCase } from '../../application/use-cases/create-budget-plan/create-budget-plan.use-case.js'
import { GetBudgetPlanUseCase } from '../../application/use-cases/get-budget-plan/get-budget-plan.use-case.js'
import { ListBudgetPlansUseCase } from '../../application/use-cases/list-budget-plans/list-budget-plans.use-case.js'
import { ReviseBudgetPlanUseCase } from '../../application/use-cases/revise-budget-plan/revise-budget-plan.use-case.js'
import { UpdateBudgetPlanUseCase } from '../../application/use-cases/update-budget-plan/update-budget-plan.use-case.js'
import {
  CreateBudgetPlanRequestDto,
  ListBudgetPlansQueryDto,
  UpdateBudgetPlanRequestDto,
} from './dto/budget-request.dto.js'
import { BudgetPlanResponseDto } from './dto/budget-response.dto.js'

@ApiTags('Finance Budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-budgets')
export class BudgetController {
  constructor(
    private readonly listPlans: ListBudgetPlansUseCase,
    private readonly getPlan: GetBudgetPlanUseCase,
    private readonly createPlan: CreateBudgetPlanUseCase,
    private readonly updatePlan: UpdateBudgetPlanUseCase,
    private readonly approvePlan: ApproveBudgetPlanUseCase,
    private readonly revisePlan: ReviseBudgetPlanUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-budgets.read')
  @ApiOperation({ summary: 'List RAPBM budget plans' })
  @ApiResponse({ status: 200, type: [BudgetPlanResponseDto] })
  async list(
    @Query() query: ListBudgetPlansQueryDto,
  ): Promise<BudgetPlanResponseDto[]> {
    const plans = await this.listPlans.execute({
      academicYearId: query.academicYearId,
      status: query.status,
    })
    return plans.map((plan) => BudgetPlanResponseDto.fromDomain(plan))
  }

  @Get(':id')
  @RequirePermissions('finance-budgets.read')
  @ApiOperation({ summary: 'Get a single RAPBM budget plan with lines' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BudgetPlanResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BudgetPlanResponseDto> {
    return BudgetPlanResponseDto.fromDomain(await this.getPlan.execute(id))
  }

  @Post()
  @RequirePermissions('finance-budgets.manage')
  @ApiOperation({ summary: 'Create a DRAFT RAPBM budget plan' })
  @ApiResponse({ status: 201, type: BudgetPlanResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBudgetPlanRequestDto,
  ): Promise<BudgetPlanResponseDto> {
    const tz = this.timeZone()
    const created = await this.createPlan.execute({
      academicYearId: dto.academicYearId,
      name: dto.name,
      startDate: parseAccountingDate(dto.startDate, tz),
      endDate: parseAccountingDate(dto.endDate, tz),
      lines: dto.lines.map((line) => ({
        fundId: line.fundId,
        categoryId: line.categoryId,
        plannedAmountCents: parseRupiahToCents(line.plannedAmount),
        note: line.note,
      })),
      actorId: user.id,
    })
    return BudgetPlanResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('finance-budgets.manage')
  @ApiOperation({ summary: 'Update a DRAFT RAPBM budget plan and its lines' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BudgetPlanResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBudgetPlanRequestDto,
  ): Promise<BudgetPlanResponseDto> {
    const tz = this.timeZone()
    const updated = await this.updatePlan.execute(id, {
      name: dto.name,
      startDate: dto.startDate
        ? parseAccountingDate(dto.startDate, tz)
        : undefined,
      endDate: dto.endDate ? parseAccountingDate(dto.endDate, tz) : undefined,
      lines: dto.lines?.map((line) => ({
        fundId: line.fundId,
        categoryId: line.categoryId,
        plannedAmountCents: parseRupiahToCents(line.plannedAmount),
        note: line.note,
      })),
      actorId: user.id,
    })
    return BudgetPlanResponseDto.fromDomain(updated)
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-budgets.approve')
  @ApiOperation({
    summary: 'Approve a DRAFT RAPBM plan and supersede any prior APPROVED plan',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BudgetPlanResponseDto })
  async approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BudgetPlanResponseDto> {
    return BudgetPlanResponseDto.fromDomain(
      await this.approvePlan.execute({ id, actorId: user.id }),
    )
  }

  @Post(':id/revise')
  @RequirePermissions('finance-budgets.manage')
  @ApiOperation({
    summary: 'Clone an APPROVED RAPBM plan into a new version DRAFT',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: BudgetPlanResponseDto })
  async revise(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BudgetPlanResponseDto> {
    return BudgetPlanResponseDto.fromDomain(
      await this.revisePlan.execute({ id, actorId: user.id }),
    )
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
