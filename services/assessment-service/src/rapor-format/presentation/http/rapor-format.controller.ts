import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import type { HomeroomCaller } from '../../../homeroom/application/services/homeroom-access.service.js'
import {
  GetRaporFormatSettingsUseCase,
  GetSubjectLayoutUseCase,
  SaveRaporFormatSettingsUseCase,
  SaveSubjectLayoutUseCase,
} from '../../application/use-cases/rapor-settings.use-case.js'
import { BuildRaporDataUseCase } from '../../application/use-cases/build-rapor-data.use-case.js'
import { ExportRaporPdfUseCase } from '../../application/use-cases/export-rapor-pdf.use-case.js'
import {
  RaporFormatQueryDto,
  SaveRaporFormatSettingsDto,
  SaveSubjectLayoutDto,
} from './dto/request/rapor-format-request.dto.js'
import {
  RaporFormatDataResponseDto,
  RaporFormatSettingsResponseDto,
  SubjectLayoutResponseDto,
} from './dto/response/rapor-format-response.dto.js'

@ApiTags('RaporFormat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rapor-format')
export class RaporFormatController {
  constructor(
    private readonly getSettings: GetRaporFormatSettingsUseCase,
    private readonly saveSettings: SaveRaporFormatSettingsUseCase,
    private readonly getLayout: GetSubjectLayoutUseCase,
    private readonly saveLayout: SaveSubjectLayoutUseCase,
    private readonly buildData: BuildRaporDataUseCase,
    private readonly exportPdf: ExportRaporPdfUseCase,
  ) {}

  @Get('settings')
  @RequirePermissions('report-cards.read')
  @ApiOperation({ summary: 'School-wide rapor format settings' })
  @ApiResponse({ status: 200, type: RaporFormatSettingsResponseDto })
  async findSettings(): Promise<RaporFormatSettingsResponseDto> {
    return RaporFormatSettingsResponseDto.fromDomain(
      await this.getSettings.execute(),
    )
  }

  @Put('settings')
  @RequirePermissions('report-cards.update')
  @ApiOperation({ summary: 'Replace the rapor format settings' })
  @ApiResponse({ status: 200, type: RaporFormatSettingsResponseDto })
  async updateSettings(
    @Body() dto: SaveRaporFormatSettingsDto,
  ): Promise<RaporFormatSettingsResponseDto> {
    return RaporFormatSettingsResponseDto.fromDomain(
      await this.saveSettings.execute({
        schoolAddress: dto.schoolAddress ?? null,
        principalName: dto.principalName ?? null,
        principalNiat: dto.principalNiat ?? null,
        homeroomName: dto.homeroomName ?? null,
        homeroomNiat: dto.homeroomNiat ?? null,
        subjectScale: dto.subjectScale,
        conductScale: dto.conductScale,
      }),
    )
  }

  @Get('grades/:gradeId/subject-layout')
  @RequirePermissions('report-cards.read')
  @ApiOperation({
    summary: 'Bidang Kajian placement of the subjects of a grade',
  })
  @ApiParam({ name: 'gradeId', format: 'uuid' })
  @ApiResponse({ status: 200, type: SubjectLayoutResponseDto })
  async findLayout(
    @Param('gradeId', ParseUUIDPipe) gradeId: string,
  ): Promise<SubjectLayoutResponseDto> {
    return SubjectLayoutResponseDto.fromDomain(
      await this.getLayout.execute(gradeId),
    )
  }

  @Put('grades/:gradeId/subject-layout')
  @RequirePermissions('report-cards.update')
  @ApiOperation({
    summary: 'Replace the Bidang Kajian placement of the subjects of a grade',
  })
  @ApiParam({ name: 'gradeId', format: 'uuid' })
  @ApiResponse({ status: 200, type: SubjectLayoutResponseDto })
  async updateLayout(
    @Param('gradeId', ParseUUIDPipe) gradeId: string,
    @Body() dto: SaveSubjectLayoutDto,
  ): Promise<SubjectLayoutResponseDto> {
    return SubjectLayoutResponseDto.fromDomain(
      await this.saveLayout.execute(
        gradeId,
        dto.entries.map((entry) => ({
          subjectId: entry.subjectId,
          groupCode: entry.groupCode,
          parentLabel: entry.parentLabel ?? null,
          sortOrder: entry.sortOrder,
        })),
      ),
    )
  }

  @Get('classrooms/:classroomId/data')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary:
      'Rapor format data of every student of a class (homeroom teacher or admin)',
  })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiResponse({ status: 200, type: RaporFormatDataResponseDto })
  async findClassData(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: RaporFormatQueryDto,
  ): Promise<RaporFormatDataResponseDto> {
    return RaporFormatDataResponseDto.fromDomain(
      await this.buildData.execute(user, classroomId, query.semesterId),
    )
  }

  @Get('classrooms/:classroomId/pdf')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary: 'Rapor PDF of a whole class, one page per student',
  })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Rapor PDF',
    type: StreamableFile,
  })
  async classPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: RaporFormatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    this.send(
      res,
      await this.exportPdf.execute(user, classroomId, query.semesterId),
      `rapor-kelas-${classroomId}.pdf`,
    )
  }

  @Get('classrooms/:classroomId/enrollments/:enrollmentId/pdf')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({ summary: 'Rapor PDF of one student of a class' })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiParam({ name: 'enrollmentId', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Rapor PDF',
    type: StreamableFile,
  })
  async studentPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('enrollmentId', ParseUUIDPipe) enrollmentId: string,
    @Query() query: RaporFormatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    this.send(
      res,
      await this.exportPdf.execute(
        user,
        classroomId,
        query.semesterId,
        enrollmentId,
      ),
      `rapor-${enrollmentId}.pdf`,
    )
  }

  private send(res: Response, pdf: Buffer, filename: string): void {
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=${filename}`,
      'Content-Length': pdf.length,
    })
    res.end(pdf)
  }
}
