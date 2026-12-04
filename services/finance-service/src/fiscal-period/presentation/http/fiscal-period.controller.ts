import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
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
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { CloseFiscalPeriodUseCase } from '../../application/use-cases/close-fiscal-period/close-fiscal-period.use-case.js'
import { ListFiscalPeriodsUseCase } from '../../application/use-cases/list-fiscal-periods/list-fiscal-periods.use-case.js'
import { ReopenFiscalPeriodUseCase } from '../../application/use-cases/reopen-fiscal-period/reopen-fiscal-period.use-case.js'
import {
  FiscalPeriodResponseDto,
  ListFiscalPeriodsQueryDto,
  ReopenFiscalPeriodRequestDto,
} from './dto/fiscal-period.dto.js'

@ApiTags('Finance Periods')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-periods')
export class FiscalPeriodController {
  constructor(
    private readonly listPeriods: ListFiscalPeriodsUseCase,
    private readonly closePeriod: CloseFiscalPeriodUseCase,
    private readonly reopenPeriod: ReopenFiscalPeriodUseCase,
  ) {}

  @Get()
  @RequirePermissions('finance-periods.read')
  @ApiOperation({ summary: 'List fiscal periods' })
  @ApiResponse({ status: 200, type: [FiscalPeriodResponseDto] })
  async list(
    @Query() query: ListFiscalPeriodsQueryDto,
  ): Promise<FiscalPeriodResponseDto[]> {
    const periods = await this.listPeriods.execute({ year: query.year })
    return periods.map((period) => FiscalPeriodResponseDto.fromDomain(period))
  }

  @Post(':year/:month/close')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-periods.close')
  @ApiOperation({ summary: 'Close a fiscal period' })
  @ApiParam({ name: 'year', type: Number })
  @ApiParam({ name: 'month', type: Number })
  @ApiResponse({ status: 200, type: FiscalPeriodResponseDto })
  async close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('year', ParseIntPipe) year: number,
    @Param('month', ParseIntPipe) month: number,
  ): Promise<FiscalPeriodResponseDto> {
    const closed = await this.closePeriod.execute({
      year,
      month,
      actorId: user.id,
    })
    return FiscalPeriodResponseDto.fromDomain(closed)
  }

  @Post(':year/:month/reopen')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-periods.reopen')
  @ApiOperation({ summary: 'Reopen a closed fiscal period' })
  @ApiParam({ name: 'year', type: Number })
  @ApiParam({ name: 'month', type: Number })
  @ApiResponse({ status: 200, type: FiscalPeriodResponseDto })
  async reopen(
    @CurrentUser() user: AuthenticatedUser,
    @Param('year', ParseIntPipe) year: number,
    @Param('month', ParseIntPipe) month: number,
    @Body() dto: ReopenFiscalPeriodRequestDto,
  ): Promise<FiscalPeriodResponseDto> {
    const reopened = await this.reopenPeriod.execute({
      year,
      month,
      reopenReason: dto.reopenReason,
      actorId: user.id,
    })
    return FiscalPeriodResponseDto.fromDomain(reopened)
  }
}
