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
import {
  AchievementUseCases,
  type AchievementInput,
} from '../../application/achievement.use-cases.js'
import {
  AchievementDto,
  AchievementListResponseDto,
  AchievementSemesterQueryDto,
  SaveAchievementDto,
} from './achievement.dto.js'

const toInput = (dto: SaveAchievementDto): AchievementInput => ({
  enrollmentId: dto.enrollmentId,
  semesterId: dto.semesterId,
  name: dto.name,
  fieldId: dto.fieldId ?? null,
  levelId: dto.levelId ?? null,
  rank: dto.rank ?? null,
  achievedOn: dto.achievedOn ?? null,
})

@ApiTags('Achievements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('achievements')
export class AchievementController {
  constructor(private readonly useCases: AchievementUseCases) {}

  @Get()
  @RequirePermissions('achievements.read')
  @ApiOperation({ summary: 'Student achievements of a term' })
  @ApiResponse({ status: 200, type: AchievementListResponseDto })
  async list(
    @Query() query: AchievementSemesterQueryDto,
  ): Promise<AchievementListResponseDto> {
    const rows = await this.useCases.list(query.semesterId)
    return { data: rows.map((row) => AchievementDto.of(row)) }
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('achievements.create')
  @ApiOperation({ summary: 'Record a student achievement' })
  @ApiResponse({ status: 204 })
  async create(@Body() dto: SaveAchievementDto): Promise<void> {
    await this.useCases.create(toInput(dto))
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('achievements.update')
  @ApiOperation({ summary: 'Change a student achievement' })
  @ApiResponse({ status: 204 })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveAchievementDto,
  ): Promise<void> {
    await this.useCases.update(id, toInput(dto))
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('achievements.delete')
  @ApiOperation({ summary: 'Delete a student achievement' })
  @ApiResponse({ status: 204 })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.useCases.remove(id)
  }
}
