import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import type { HomeroomCaller } from '../../application/services/homeroom-access.service.js'
import { FinalScoresUseCase } from '../../application/use-cases/final-scores/final-scores.use-case.js'
import { HomeroomSemesterQueryDto } from './dto/request/homeroom-semester-query.dto.js'
import { HomeroomClassroomListResponseDto } from './dto/response/homeroom-classroom-response.dto.js'
import { ClassFinalScoresResponseDto } from './dto/response/final-score-response.dto.js'

@ApiTags('Final Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('final-scores')
export class FinalScoreController {
  constructor(private readonly finalScores: FinalScoresUseCase) {}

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
      'Final score of every subject of a class, with its daily, assignment, UTS and UAS averages; a subject teacher sees only their subjects',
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
}
