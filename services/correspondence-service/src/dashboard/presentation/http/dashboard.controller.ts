import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequireAnyPermission } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardQueryDto } from './dto/dashboard-query.dto.js'
import { DashboardSummaryResponseDto } from './dto/dashboard-response.dto.js'

@ApiTags('Correspondence Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/dashboard')
export class DashboardController {
  constructor(private readonly getDashboardUseCase: GetDashboardUseCase) {}

  @Get()
  @RequireAnyPermission(
    'correspondence-letters.read',
    'correspondence-incoming.read',
    'correspondence-dispositions.read',
    'correspondence-dispositions.read-own',
  )
  @ApiOperation({
    summary: 'Get correspondence dashboard summary counters for a year',
  })
  @ApiResponse({ status: 200, type: DashboardSummaryResponseDto })
  async getSummary(
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardSummaryResponseDto> {
    const summary = await this.getDashboardUseCase.execute(query.year)
    return DashboardSummaryResponseDto.fromDomain(summary)
  }
}
