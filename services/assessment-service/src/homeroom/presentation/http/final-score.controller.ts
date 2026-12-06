import {
  Controller,
  Body,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common'
import type { Response } from 'express'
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
import type { HomeroomCaller } from '../../application/services/homeroom-access.service.js'
import { FinalScoresUseCase } from '../../application/use-cases/final-scores/final-scores.use-case.js'
import { ExportFinalScorePdfUseCase } from '../../application/use-cases/export-final-score-pdf/export-final-score-pdf.use-case.js'
import { SaveManualScoresUseCase } from '../../application/use-cases/save-manual-scores/save-manual-scores.use-case.js'
import { SubmitScoresUseCase } from '../../application/use-cases/submit-scores/submit-scores.use-case.js'
import { SaveManualScoresDto } from './dto/request/save-manual-scores.dto.js'
import { HomeroomSemesterQueryDto } from './dto/request/homeroom-semester-query.dto.js'
import { HomeroomClassroomListResponseDto } from './dto/response/homeroom-classroom-response.dto.js'
import {
  ClassFinalScoresResponseDto,
  ScoreSubmissionResultDto,
} from './dto/response/final-score-response.dto.js'

@ApiTags('Final Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('final-scores')
export class FinalScoreController {
  constructor(
    private readonly finalScores: FinalScoresUseCase,
    private readonly manualScores: SaveManualScoresUseCase,
    private readonly finalScorePdf: ExportFinalScorePdfUseCase,
    private readonly submitScores: SubmitScoresUseCase,
  ) {}

  @Get('classrooms')
  @RequirePermissions('student-scores.read')
  @ApiOperation({
    summary:
      'Classrooms whose final scores the caller may see: all of them for admins, else the homeroom class and the taught classes',
  })
  @ApiResponse({ status: 200, type: HomeroomClassroomListResponseDto })
  async classrooms(
    @CurrentUser() user: HomeroomCaller,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<HomeroomClassroomListResponseDto> {
    return HomeroomClassroomListResponseDto.fromDomain(
      await this.finalScores.classrooms(user, query.semesterId),
    )
  }

  @Get('classrooms/:classroomId')
  @RequirePermissions('student-scores.read')
  @ApiOperation({
    summary:
      'Final score of every subject of a class, with its daily, assignment, ASTS and ASAS averages; a subject teacher sees only their subjects',
  })
  @ApiResponse({ status: 200, type: ClassFinalScoresResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async forClassroom(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<ClassFinalScoresResponseDto> {
    return ClassFinalScoresResponseDto.fromDomain(
      await this.finalScores.forClassroom(user, classroomId, query.semesterId),
    )
  }

  @Get('classrooms/:classroomId/subjects/:subjectId/pdf')
  @RequirePermissions('student-scores.read')
  @ApiOperation({
    summary:
      'Final scores of one subject of a class as a portrait PDF, for the subject teacher to check',
  })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiParam({ name: 'subjectId', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Final score PDF',
    type: StreamableFile,
  })
  async subjectPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('subjectId', ParseUUIDPipe) subjectId: string,
    @Query() query: HomeroomSemesterQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const pdf = await this.finalScorePdf.execute(
      user,
      classroomId,
      subjectId,
      query.semesterId,
    )
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=nilai-akhir-${subjectId}.pdf`,
      'Content-Length': pdf.length,
    })
    res.end(pdf)
  }

  @Post('classrooms/:classroomId/subjects/:subjectId/submissions')
  @HttpCode(201)
  @RequirePermissions('student-scores.update')
  @ApiOperation({
    summary:
      "Send a subject's current scores in a class to the homeroom teacher; homeroom views read the latest send",
  })
  @ApiResponse({ status: 201, type: ScoreSubmissionResultDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiParam({ name: 'subjectId', format: 'uuid' })
  async submit(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('subjectId', ParseUUIDPipe) subjectId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<ScoreSubmissionResultDto> {
    return ScoreSubmissionResultDto.fromDomain(
      await this.submitScores.execute(user, {
        classroomId,
        subjectId,
        semesterId: query.semesterId,
      }),
    )
  }

  @Put('classrooms/:classroomId/subjects/:subjectId/manual')
  @HttpCode(204)
  @RequirePermissions('student-scores.update')
  @ApiOperation({
    summary:
      'Set or clear (null) the manual final score of a subject, which replaces the calculated one',
  })
  @ApiResponse({ status: 204 })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiParam({ name: 'subjectId', format: 'uuid' })
  async saveManual(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('subjectId', ParseUUIDPipe) subjectId: string,
    @Query() query: HomeroomSemesterQueryDto,
    @Body() dto: SaveManualScoresDto,
  ): Promise<void> {
    await this.manualScores.execute(user, {
      classroomId,
      subjectId,
      semesterId: query.semesterId,
      records: dto.scores.map((s) => ({
        enrollmentId: s.enrollmentId,
        score: s.score ?? null,
      })),
    })
  }
}
