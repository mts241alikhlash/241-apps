import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardQueryDto, DashboardResponseDto } from './dto/dashboard.dto.js'

@ApiTags('Finance Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-dashboard')
export class DashboardController {
  constructor(
    private readonly getDashboardUseCase: GetDashboardUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-dashboards.read')
  @ApiOperation({
    summary:
      'Get finance dashboard summary with cash accounts, funds, approvals, daily receipts, alumni receivables, monthly flows, and activity recaps by class',
  })
  @ApiResponse({ status: 200, type: DashboardResponseDto })
  async getDashboard(
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const summary = await this.getDashboardUseCase.execute({
      year: query.year,
      months: query.months,
      date: query.date ? parseAccountingDate(query.date, timeZone) : undefined,
      academicYearId: query.academicYearId,
    })
    return DashboardResponseDto.fromDomain(summary)
  }
}
