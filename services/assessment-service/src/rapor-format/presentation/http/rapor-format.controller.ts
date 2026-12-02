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
  SaveRaporFormatSettingsUseCase,
} from '../../application/use-cases/rapor-settings.use-case.js'
import { BuildRaporDataUseCase } from '../../application/use-cases/build-rapor-data.use-case.js'
import { ExportRaporPdfUseCase } from '../../application/use-cases/export-rapor-pdf.use-case.js'
import {
  RaporFormatQueryDto,
  SaveRaporFormatSettingsDto,
} from './dto/request/rapor-format-request.dto.js'
import {
  RaporFormatDataResponseDto,
  RaporFormatSettingsResponseDto,
} from './dto/response/rapor-format-response.dto.js'

@ApiTags('RaporFormat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('report-card-formats')
export class RaporFormatController {
  constructor(
    private readonly getSettings: GetRaporFormatSettingsUseCase,
    private readonly saveSettings: SaveRaporFormatSettingsUseCase,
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
        printPlace: dto.printPlace?.trim() || null,
        printDate: dto.printDate ?? null,
        conductScale: dto.conductScale,
      }),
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
      await this.buildData.execute(
        user,
        classroomId,
        query.semesterId,
        undefined,
        query.part,
      ),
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
      await this.exportPdf.execute(
        user,
        classroomId,
        query.semesterId,
        undefined,
        query.part,
      ),
      `${query.part ?? 'rapor'}-kelas-${classroomId}.pdf`,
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
        query.part,
      ),
      `${query.part ?? 'rapor'}-${enrollmentId}.pdf`,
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
