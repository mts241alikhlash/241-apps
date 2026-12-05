import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import {
  RequireAnyPermission,
  RequirePermissions,
} from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import {
  ExtracurricularUseCases,
  type ExtracurricularInput,
  type MembersActor,
} from '../../application/extracurricular.use-cases.js'
import {
  ExtracurricularDto,
  ExtracurricularListResponseDto,
  ExtracurricularMembersResponseDto,
  ExtracurricularSemesterQueryDto,
  SaveExtracurricularDto,
  SaveExtracurricularMembersDto,
} from './extracurricular.dto.js'

const toInput = (dto: SaveExtracurricularDto): ExtracurricularInput => ({
  name: dto.name,
  description: dto.description?.trim() || null,
  supervisorEmployeeId: dto.supervisorEmployeeId ?? null,
  schedules: dto.schedules.map((s) => ({
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    place: s.place?.trim() || null,
  })),
})

@ApiTags('Extracurriculars')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('extracurriculars')
export class ExtracurricularController {
  constructor(private readonly useCases: ExtracurricularUseCases) {}

  @Get()
  @RequirePermissions('extracurriculars.read')
  @ApiOperation({
    summary: 'Extracurriculars with schedules and member count in a term',
  })
  @ApiResponse({ status: 200, type: ExtracurricularListResponseDto })
  async list(
    @Query() query: ExtracurricularSemesterQueryDto,
  ): Promise<ExtracurricularListResponseDto> {
    const rows = await this.useCases.list(query.semesterId)
    return { data: rows.map((row) => ExtracurricularDto.of(row)) }
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('extracurriculars.manage')
  @ApiOperation({ summary: 'Create an extracurricular' })
  async create(@Body() dto: SaveExtracurricularDto): Promise<void> {
    await this.useCases.create(toInput(dto))
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('extracurriculars.manage')
  @ApiOperation({ summary: 'Update an extracurricular and its schedules' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveExtracurricularDto,
  ): Promise<void> {
    await this.useCases.update(id, toInput(dto))
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('extracurriculars.manage')
  @ApiOperation({ summary: 'Delete an extracurricular' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.useCases.remove(id)
  }

  @Get(':id/members')
  @RequireAnyPermission(
    'extracurriculars.read',
    'extracurricular-members.manage',
  )
  @ApiOperation({ summary: 'Enrollment ids of the members in a term' })
  @ApiResponse({ status: 200, type: ExtracurricularMembersResponseDto })
  async members(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExtracurricularSemesterQueryDto,
  ): Promise<ExtracurricularMembersResponseDto> {
    return { data: await this.useCases.members(id, query.semesterId) }
  }

  @Put(':id/members')
  @RequireAnyPermission(
    'extracurriculars.manage',
    'extracurricular-members.manage',
  )
  @ApiOperation({
    summary:
      'Replace the members of an extracurricular in a term; a supervisor only their own',
  })
  @ApiResponse({ status: 200, type: ExtracurricularMembersResponseDto })
  async saveMembers(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExtracurricularSemesterQueryDto,
    @Body() dto: SaveExtracurricularMembersDto,
    @CurrentUser() user: MembersActor,
  ): Promise<ExtracurricularMembersResponseDto> {
    return {
      data: await this.useCases.saveMembers(
        id,
        query.semesterId,
        dto.enrollmentIds,
        user,
      ),
    }
  }
}
