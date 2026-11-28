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
  GetPersisRaporSettingsUseCase,
  GetSubjectLayoutUseCase,
  SavePersisRaporSettingsUseCase,
  SaveSubjectLayoutUseCase,
} from '../../application/use-cases/persis-rapor-settings.use-case.js'
import { BuildPersisRaporDataUseCase } from '../../application/use-cases/build-persis-rapor-data.use-case.js'
import { ExportPersisRaporPdfUseCase } from '../../application/use-cases/export-persis-rapor-pdf.use-case.js'
import {
  PersisRaporQueryDto,
  SavePersisRaporSettingsDto,
  SaveSubjectLayoutDto,
} from './dto/request/persis-rapor-request.dto.js'
import {
  PersisRaporDataResponseDto,
  PersisRaporSettingsResponseDto,
  SubjectLayoutResponseDto,
} from './dto/response/persis-rapor-response.dto.js'

@ApiTags('PersisRapor')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('persis-rapor')
export class PersisRaporController {
  constructor(
    private readonly getSettings: GetPersisRaporSettingsUseCase,
    private readonly saveSettings: SavePersisRaporSettingsUseCase,
    private readonly getLayout: GetSubjectLayoutUseCase,
    private readonly saveLayout: SaveSubjectLayoutUseCase,
    private readonly buildData: BuildPersisRaporDataUseCase,
    private readonly exportPdf: ExportPersisRaporPdfUseCase,
  ) {}

  @Get('settings')
  @RequirePermissions('report-cards.read')
  @ApiOperation({ summary: 'School-wide Persis rapor settings' })
  @ApiResponse({ status: 200, type: PersisRaporSettingsResponseDto })
  async findSettings(): Promise<PersisRaporSettingsResponseDto> {
    return PersisRaporSettingsResponseDto.fromDomain(
      await this.getSettings.execute(),
    )
  }

  @Put('settings')
  @RequirePermissions('report-cards.update')
  @ApiOperation({ summary: 'Replace the Persis rapor settings' })
  @ApiResponse({ status: 200, type: PersisRaporSettingsResponseDto })
  async updateSettings(
    @Body() dto: SavePersisRaporSettingsDto,
  ): Promise<PersisRaporSettingsResponseDto> {
    return PersisRaporSettingsResponseDto.fromDomain(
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
      'Persis rapor data of every student of a class (homeroom teacher or admin)',
  })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiResponse({ status: 200, type: PersisRaporDataResponseDto })
  async findClassData(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: PersisRaporQueryDto,
  ): Promise<PersisRaporDataResponseDto> {
    return PersisRaporDataResponseDto.fromDomain(
      await this.buildData.execute(user, classroomId, query.semesterId),
    )
  }

  @Get('classrooms/:classroomId/pdf')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary: 'Persis rapor PDF of a whole class, one page per student',
  })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Persis rapor PDF',
    type: StreamableFile,
  })
  async classPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: PersisRaporQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    this.send(
      res,
      await this.exportPdf.execute(user, classroomId, query.semesterId),
      `rapor-persis-kelas-${classroomId}.pdf`,
    )
  }

  @Get('classrooms/:classroomId/enrollments/:enrollmentId/pdf')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({ summary: 'Persis rapor PDF of one student of a class' })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiParam({ name: 'enrollmentId', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Persis rapor PDF',
    type: StreamableFile,
  })
  async studentPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Param('enrollmentId', ParseUUIDPipe) enrollmentId: string,
    @Query() query: PersisRaporQueryDto,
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
      `rapor-persis-${enrollmentId}.pdf`,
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
