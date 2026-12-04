import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import {
  ExamScoreAdjustmentUseCase,
  type ExamAdjustmentActor,
  type ExamAdjustmentScope,
} from '../../application/use-cases/exam-score-adjustment/exam-score-adjustment.use-case.js'
import {
  ExamScoreAdjustmentScopeDto,
  ExamScoreAdjustmentsResponseDto,
  SaveExamScoreAdjustmentsDto,
} from './dto/request/exam-score-adjustment.dto.js'

const scopeOf = (dto: ExamScoreAdjustmentScopeDto): ExamAdjustmentScope => ({
  classroomId: dto.classroomId,
  subjectId: dto.subjectId,
  semesterId: dto.semesterId,
  examTitle: dto.examTitle,
  eventName: dto.eventName ?? null,
  examType: dto.examType ?? null,
})

@ApiTags('Exam Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('exam-scores/adjustments')
export class ExamScoreAdjustmentController {
  constructor(private readonly adjustments: ExamScoreAdjustmentUseCase) {}

  @Get()
  @RequirePermissions('exam-scores.read')
  @ApiOperation({
    summary:
      'Original and adjusted score of one exam for every student of a class',
  })
  @ApiResponse({ status: 200, type: ExamScoreAdjustmentsResponseDto })
  async findAll(
    @CurrentUser() user: ExamAdjustmentActor,
    @Query() query: ExamScoreAdjustmentScopeDto,
  ): Promise<ExamScoreAdjustmentsResponseDto> {
    return this.adjustments.list(user, scopeOf(query))
  }

  @Put()
  @HttpCode(204)
  @RequirePermissions('student-scores.update')
  @ApiOperation({
    summary:
      'Set or clear (null) the adjusted score of an exam, which replaces the original in the final score',
  })
  @ApiResponse({ status: 204 })
  async save(
    @CurrentUser() user: ExamAdjustmentActor,
    @Body() dto: SaveExamScoreAdjustmentsDto,
  ): Promise<void> {
    await this.adjustments.save(
      user,
      scopeOf(dto),
      dto.scores.map((row) => ({
        studentId: row.studentId,
        adjustedScore: row.adjustedScore ?? null,
      })),
    )
  }
}
