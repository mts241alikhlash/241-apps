import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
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
import type { HomeroomCaller } from '../../application/services/homeroom-access.service.js'
import { GetHomeroomDataUseCase } from '../../application/use-cases/get-homeroom-data/get-homeroom-data.use-case.js'
import { SaveHomeroomDataUseCase } from '../../application/use-cases/save-homeroom-data/save-homeroom-data.use-case.js'
import { ExportLeggerPdfUseCase } from '../../application/use-cases/export-legger-pdf/export-legger-pdf.use-case.js'
import { GetLeggerUseCase } from '../../application/use-cases/get-legger/get-legger.use-case.js'
import { ListHomeroomClassroomsUseCase } from '../../application/use-cases/list-homeroom-classrooms/list-homeroom-classrooms.use-case.js'
import { HomeroomLockUseCase } from '../../application/use-cases/homeroom-lock/homeroom-lock.use-case.js'
import { SaveHomeroomDataDto } from './dto/request/save-homeroom-data.dto.js'
import {
  HomeroomClassroomsQueryDto,
  HomeroomSemesterQueryDto,
} from './dto/request/homeroom-semester-query.dto.js'
import { LeggerResponseDto } from './dto/response/legger-response.dto.js'
import {
  HomeroomDataResponseDto,
  HomeroomLockResponseDto,
  HomeroomUnlockResponseDto,
  SaveHomeroomDataResponseDto,
} from './dto/response/homeroom-response.dto.js'
import { HomeroomClassroomListResponseDto } from './dto/response/homeroom-classroom-response.dto.js'

@ApiTags('Homeroom')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('homeroom')
export class HomeroomController {
  constructor(
    private readonly getData: GetHomeroomDataUseCase,
    private readonly saveData: SaveHomeroomDataUseCase,
    private readonly legger: GetLeggerUseCase,
    private readonly leggerPdf: ExportLeggerPdfUseCase,
    private readonly classrooms: ListHomeroomClassroomsUseCase,
    private readonly homeroomLock: HomeroomLockUseCase,
  ) {}

  @Get('classrooms')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary: 'Classrooms the caller is homeroom teacher of, for one term',
  })
  @ApiResponse({ status: 200, type: HomeroomClassroomListResponseDto })
  async findClassrooms(
    @CurrentUser() user: HomeroomCaller,
    @Query() query: HomeroomClassroomsQueryDto,
  ): Promise<HomeroomClassroomListResponseDto> {
    return HomeroomClassroomListResponseDto.fromDomain(
      await this.classrooms.execute(user, query.semesterId, query.mineOnly),
    )
  }

  @Get('classrooms/:classroomId/legger')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary:
      'Class legger: final subject scores, total, average, rank and absences',
  })
  @ApiResponse({ status: 200, type: LeggerResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async findLegger(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<LeggerResponseDto> {
    return LeggerResponseDto.fromDomain(
      await this.legger.execute(user, classroomId, query.semesterId),
    )
  }

  @Get('classrooms/:classroomId/legger/pdf')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({ summary: 'Class legger as a landscape PDF' })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Legger PDF', type: StreamableFile })
  async findLeggerPdf(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const pdf = await this.leggerPdf.execute(
      user,
      classroomId,
      query.semesterId,
    )
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=legger-${classroomId}.pdf`,
      'Content-Length': pdf.length,
    })
    res.end(pdf)
  }

  @Get('classrooms/:classroomId/data')
  @RequirePermissions('homeroom-records.read')
  @ApiOperation({
    summary: 'Homeroom rapor data of a class (homeroom teacher or admin)',
    description:
      'Absence fields never saved are prefilled from the attendance totals of the semester.',
  })
  @ApiResponse({ status: 200, type: HomeroomDataResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async findData(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<HomeroomDataResponseDto> {
    return HomeroomDataResponseDto.fromDomain(
      await this.getData.execute(user, classroomId, query.semesterId),
    )
  }

  @Put('classrooms/:classroomId/data')
  @RequirePermissions('homeroom-records.manage')
  @ApiOperation({
    summary:
      'Save homeroom rapor data of a class (replaces each listed student record)',
  })
  @ApiResponse({ status: 200, type: SaveHomeroomDataResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async saveDataForClass(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
    @Body() dto: SaveHomeroomDataDto,
  ): Promise<SaveHomeroomDataResponseDto> {
    return SaveHomeroomDataResponseDto.fromDomain(
      await this.saveData.execute(user, classroomId, {
        semesterId: query.semesterId,
        students: dto.students.map((student) => student.toInput()),
      }),
    )
  }

  @Post('classrooms/:classroomId/lock')
  @HttpCode(200)
  @RequirePermissions('homeroom-records.manage')
  @ApiOperation({
    summary:
      'Lock a classroom for rapor history: publishes report cards and freezes writes',
  })
  @ApiResponse({ status: 200, type: HomeroomLockResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async lockClassroom(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<HomeroomLockResponseDto> {
    return HomeroomLockResponseDto.fromDomain(
      await this.homeroomLock.lock(user, classroomId, query.semesterId),
    )
  }

  @Post('classrooms/:classroomId/unlock')
  @HttpCode(200)
  @RequirePermissions('homeroom-records.manage')
  @ApiOperation({
    summary:
      'Unlock a classroom: returns published report cards to draft and re-enables writes',
  })
  @ApiResponse({ status: 200, type: HomeroomUnlockResponseDto })
  @ApiParam({ name: 'classroomId', format: 'uuid' })
  async unlockClassroom(
    @CurrentUser() user: HomeroomCaller,
    @Param('classroomId', ParseUUIDPipe) classroomId: string,
    @Query() query: HomeroomSemesterQueryDto,
  ): Promise<HomeroomUnlockResponseDto> {
    return HomeroomUnlockResponseDto.fromDomain(
      await this.homeroomLock.unlock(user, classroomId, query.semesterId),
    )
  }
}
