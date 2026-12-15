import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  CocurricularUseCases,
  type CocurricularCaller,
} from '../../application/cocurricular.use-cases.js'
import {
  CocurricularClassroomListResponseDto,
  CocurricularClassroomsQueryDto,
  CocurricularDetailDto,
  CocurricularDetailResponseDto,
  CocurricularDimensionListResponseDto,
  CocurricularSemesterQueryDto,
  CocurricularTeachersResponseDto,
  CreateActivityDto,
  SaveLevelsDto,
  SetTeachersDto,
  UpdateActivityDto,
} from './cocurricular.dto.js'

@ApiTags('Cocurricular')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cocurricular-scores')
export class CocurricularController {
  constructor(private readonly useCases: CocurricularUseCases) {}

  @Get('dimensions')
  @RequirePermissions('cocurricular-scores.read')
  @ApiOperation({ summary: 'Selectable DPL and Panca Cinta dimensions' })
  @ApiResponse({ status: 200, type: CocurricularDimensionListResponseDto })
  dimensions(): CocurricularDimensionListResponseDto {
    return CocurricularDimensionListResponseDto.all()
  }

  @Get('classrooms')
  @RequirePermissions('cocurricular-scores.read')
  @ApiOperation({
    summary:
      'Classes the caller may open: assigned, supervised as homeroom, or all with manage-all',
  })
  @ApiResponse({ status: 200, type: CocurricularClassroomListResponseDto })
  async classrooms(
    @CurrentUser() user: CocurricularCaller,
    @Query() query: CocurricularClassroomsQueryDto,
  ): Promise<CocurricularClassroomListResponseDto> {
    return {
      data: await this.useCases.classrooms(
        user,
        query.semesterId,
        query.mineOnly,
      ),
    }
  }

  @Get('classrooms/:classroomId')
  @RequirePermissions('cocurricular-scores.read')
  @ApiOperation({ summary: 'Activities and student levels of a class' })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async detail(
    @CurrentUser() user: CocurricularCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: CocurricularSemesterQueryDto,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.detail(user, classroomId, query.semesterId),
      ),
    }
  }

  @Post('classrooms/:classroomId/activities')
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({ summary: 'Add an activity to an assigned class' })
  @ApiResponse({ status: 201, type: CocurricularDetailResponseDto })
  async createActivity(
    @CurrentUser() user: CocurricularCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: CocurricularSemesterQueryDto,
    @Body() body: CreateActivityDto,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.createActivity(
          user,
          classroomId,
          body,
          query.semesterId,
        ),
      ),
    }
  }

  @Patch('activities/:id')
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({ summary: 'Edit an activity; creator or manage-all only' })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async updateActivity(
    @CurrentUser() user: CocurricularCaller,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateActivityDto,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.updateActivity(user, id, body),
      ),
    }
  }

  @Delete('activities/:id')
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({ summary: 'Delete an activity; creator or manage-all only' })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async deleteActivity(
    @CurrentUser() user: CocurricularCaller,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.deleteActivity(user, id),
      ),
    }
  }

  @Put('activities/:id/scores')
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({ summary: 'Save the level of students for an activity' })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async saveScores(
    @CurrentUser() user: CocurricularCaller,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SaveLevelsDto,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.saveScores(user, id, body.scores),
      ),
    }
  }

  @Post('activities/:id/submit')
  @HttpCode(200)
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({
    summary: 'Send an activity scores snapshot to the homeroom teacher / rapor',
  })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async submitActivity(
    @CurrentUser() user: CocurricularCaller,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.submitActivity(user, id),
      ),
    }
  }

  @Post('classrooms/:classroomId/submit')
  @HttpCode(200)
  @RequirePermissions('cocurricular-scores.manage')
  @ApiOperation({
    summary:
      'Send every scored cocurricular activity in a class to the homeroom teacher / rapor',
  })
  @ApiResponse({ status: 200, type: CocurricularDetailResponseDto })
  async submitClassroom(
    @CurrentUser() user: CocurricularCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: CocurricularSemesterQueryDto,
  ): Promise<CocurricularDetailResponseDto> {
    return {
      data: CocurricularDetailDto.of(
        await this.useCases.submitClassroom(
          user,
          classroomId,
          query.semesterId,
        ),
      ),
    }
  }

  @Get('classrooms/:classroomId/teachers')
  @RequirePermissions('cocurricular-scores.manage-all')
  @ApiOperation({ summary: 'Employee ids assigned to a class' })
  @ApiResponse({ status: 200, type: CocurricularTeachersResponseDto })
  async teachers(
    @CurrentUser() user: CocurricularCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: CocurricularSemesterQueryDto,
  ): Promise<CocurricularTeachersResponseDto> {
    return {
      data: await this.useCases.teachers(user, classroomId, query.semesterId),
    }
  }

  @Put('classrooms/:classroomId/teachers')
  @RequirePermissions('cocurricular-scores.manage-all')
  @ApiOperation({ summary: 'Replace the teachers assigned to a class' })
  @ApiResponse({ status: 200, type: CocurricularTeachersResponseDto })
  async setTeachers(
    @CurrentUser() user: CocurricularCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: CocurricularSemesterQueryDto,
    @Body() body: SetTeachersDto,
  ): Promise<CocurricularTeachersResponseDto> {
    return {
      data: await this.useCases.setTeachers(
        user,
        classroomId,
        body.employeeIds,
        query.semesterId,
      ),
    }
  }
}
