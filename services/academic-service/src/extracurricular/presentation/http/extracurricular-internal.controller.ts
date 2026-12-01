import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { ExtracurricularUseCases } from '../../application/extracurricular.use-cases.js'
import {
  ExtracurricularRosterDto,
  ExtracurricularRosterListResponseDto,
  ExtracurricularSemesterQueryDto,
} from './extracurricular.dto.js'

@ApiTags('Extracurriculars')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('extracurriculars')
export class ExtracurricularInternalController {
  constructor(private readonly useCases: ExtracurricularUseCases) {}

  @Get('rosters')
  @ApiOperation({
    summary:
      'Every extracurricular with its supervisor and members in a term, for assessment-service scores',
  })
  @ApiResponse({ status: 200, type: ExtracurricularRosterListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async rosters(
    @Query() query: ExtracurricularSemesterQueryDto,
  ): Promise<ExtracurricularRosterListResponseDto> {
    const rows = await this.useCases.rosters(query.semesterId)
    return { data: rows.map((row) => ExtracurricularRosterDto.of(row)) }
  }
}
