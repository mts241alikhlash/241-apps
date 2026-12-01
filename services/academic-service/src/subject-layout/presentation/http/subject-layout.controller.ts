import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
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
import { SubjectLayoutUseCases } from '../../application/subject-layout.use-cases.js'
import {
  SaveSubjectLayoutDto,
  SubjectLayoutResponseDto,
} from './subject-layout.dto.js'

@ApiTags('Subject Layouts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('subject-layouts')
export class SubjectLayoutController {
  constructor(private readonly useCases: SubjectLayoutUseCases) {}

  @Get(':gradeId')
  @RequirePermissions('subjects.read')
  @ApiOperation({ summary: 'Subject order and sub-groups of a grade' })
  @ApiResponse({ status: 200, type: SubjectLayoutResponseDto })
  async list(
    @Param('gradeId', ParseUUIDPipe) gradeId: string,
  ): Promise<SubjectLayoutResponseDto> {
    return { data: await this.useCases.list(gradeId) }
  }

  @Put(':gradeId')
  @RequirePermissions('subjects.update')
  @ApiOperation({ summary: 'Replace the subject order of a grade' })
  @ApiResponse({ status: 200, type: SubjectLayoutResponseDto })
  async replace(
    @Param('gradeId', ParseUUIDPipe) gradeId: string,
    @Body() dto: SaveSubjectLayoutDto,
  ): Promise<SubjectLayoutResponseDto> {
    return {
      data: await this.useCases.replace(
        gradeId,
        dto.entries.map((entry) => ({
          subjectId: entry.subjectId,
          parentLabel: entry.parentLabel ?? null,
          sortOrder: entry.sortOrder,
        })),
      ),
    }
  }
}
