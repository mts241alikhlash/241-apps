import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardQueryDto, DashboardResponseDto } from './dto/dashboard.dto.js'

@ApiTags('Finance Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-dashboard')
export class DashboardController {
  constructor(private readonly getDashboardUseCase: GetDashboardUseCase) {}

  @Get()
  @RequirePermissions('finance-dashboards.read')
  @ApiOperation({
    summary:
      'Get finance dashboard summary with cash accounts, funds, approvals, and monthly flows',
  })
  @ApiResponse({ status: 200, type: DashboardResponseDto })
  async getDashboard(
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    const summary = await this.getDashboardUseCase.execute({
      year: query.year,
      months: query.months,
    })
    return DashboardResponseDto.fromDomain(summary)
  }
}
