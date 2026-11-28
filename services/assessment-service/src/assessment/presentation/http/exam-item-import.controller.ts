import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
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
  ExamItemImportTitlesQueryDto,
  ExamItemImportDto,
  ExamItemImportPreviewResponseDto,
  ExamItemImportResultResponseDto,
  ExamItemImportTitlesResponseDto,
} from './dto/request/exam-item-import.dto.js'
import { ExamItemImportUseCase } from '../../application/use-cases/exam-item-import/exam-item-import.use-case.js'
import { teachingActorOf } from './teaching-actor.js'

@ApiTags('Assessment Items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('exam-item-imports')
export class ExamItemImportController {
  constructor(private readonly importUC: ExamItemImportUseCase) {}

  @Get('titles')
  @RequirePermissions('exam-scores.read')
  @ApiOperation({
    summary: 'List the exam titles of the semester for one class and subject',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam titles',
    type: ExamItemImportTitlesResponseDto,
  })
  async titles(
    @Query() query: ExamItemImportTitlesQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ExamItemImportTitlesResponseDto> {
    return {
      titles: await this.importUC.listTitles(
        query.teachingAssignmentId,
        teachingActorOf(user),
      ),
    }
  }

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('exam-scores.read')
  @ApiOperation({
    summary: 'Preview which exam scores would fill a FINAL item',
  })
  @ApiResponse({
    status: 200,
    description: 'Matched and unmatched rows',
    type: ExamItemImportPreviewResponseDto,
  })
  async preview(
    @Body() dto: ExamItemImportDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ExamItemImportPreviewResponseDto> {
    return this.importUC.preview(
      dto.teachingAssignmentId,
      dto.examTitle,
      teachingActorOf(user),
    )
  }

  @Post('apply')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('assessment-items.create', 'student-scores.create')
  @ApiOperation({
    summary:
      'Create or reuse the FINAL item named after the exam and write the matched scores',
  })
  @ApiResponse({
    status: 200,
    description: 'Scores written',
    type: ExamItemImportResultResponseDto,
  })
  async apply(
    @Body() dto: ExamItemImportDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ExamItemImportResultResponseDto> {
    return this.importUC.apply(
      dto.teachingAssignmentId,
      dto.examTitle,
      teachingActorOf(user),
    )
  }
}
