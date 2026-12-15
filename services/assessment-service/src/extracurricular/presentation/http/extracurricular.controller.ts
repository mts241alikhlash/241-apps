import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import {
  ExtracurricularScoreUseCases,
  type ScoreCaller,
} from '../../application/extracurricular.use-cases.js'
import {
  ExtracurricularListQueryDto,
  ExtracurricularScoreDto,
  ExtracurricularScoreListResponseDto,
  ExtracurricularScoreSummaryDto,
  ExtracurricularScoreSummaryListResponseDto,
  ExtracurricularSemesterQueryDto,
  SaveExtracurricularScoresDto,
} from './extracurricular.dto.js'

@ApiTags('Extracurricular Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('extracurricular-scores')
export class ExtracurricularScoreController {
  constructor(private readonly useCases: ExtracurricularScoreUseCases) {}

  @Get()
  @RequirePermissions('extracurricular-scores.read')
  @ApiOperation({
    summary:
      'Extracurriculars of a term with member and scored counts, and whether the caller may fill them',
  })
  @ApiResponse({
    status: 200,
    type: ExtracurricularScoreSummaryListResponseDto,
  })
  async list(
    @CurrentUser() user: ScoreCaller,
    @Query() query: ExtracurricularListQueryDto,
  ): Promise<ExtracurricularScoreSummaryListResponseDto> {
    const rows = await this.useCases.list(
      user,
      query.semesterId,
      query.mineOnly,
    )
    return { data: rows.map((row) => ExtracurricularScoreSummaryDto.of(row)) }
  }

  @Get(':id')
  @RequirePermissions('extracurricular-scores.read')
  @ApiOperation({ summary: 'Members of an extracurricular with their scores' })
  @ApiResponse({ status: 200, type: ExtracurricularScoreListResponseDto })
  async scores(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExtracurricularSemesterQueryDto,
  ): Promise<ExtracurricularScoreListResponseDto> {
    const rows = await this.useCases.scores(id, query.semesterId)
    return { data: rows.map((row) => ExtracurricularScoreDto.of(row)) }
  }

  @Put(':id')
  @RequirePermissions('extracurricular-scores.manage')
  @ApiOperation({
    summary:
      'Save member scores; only the supervisor or extracurricular-scores.manage-all; the rapor data of each student follows',
  })
  @ApiResponse({ status: 200, type: ExtracurricularScoreListResponseDto })
  async save(
    @CurrentUser() user: ScoreCaller,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExtracurricularSemesterQueryDto,
    @Body() dto: SaveExtracurricularScoresDto,
  ): Promise<ExtracurricularScoreListResponseDto> {
    const rows = await this.useCases.save(
      user,
      id,
      dto.scores.map((s) => ({
        enrollmentId: s.enrollmentId,
        grade: s.grade ?? null,
        description: s.description ?? null,
      })),
      query.semesterId,
    )
    return { data: rows.map((row) => ExtracurricularScoreDto.of(row)) }
  }
}
