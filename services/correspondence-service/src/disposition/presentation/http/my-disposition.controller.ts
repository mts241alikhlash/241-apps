import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import type { Response } from 'express'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { sanitizeDownloadFilename } from '../../../shared/presentation/http/download-filename.js'
import { DownloadMyDispositionFileUseCase } from '../../application/use-cases/download-my-disposition-file/download-my-disposition-file.use-case.js'
import { GetMyDispositionUseCase } from '../../application/use-cases/get-my-disposition/get-my-disposition.use-case.js'
import { ListMyDispositionsUseCase } from '../../application/use-cases/list-my-dispositions/list-my-dispositions.use-case.js'
import { UpdateMyDispositionUseCase } from '../../application/use-cases/update-my-disposition/update-my-disposition.use-case.js'
import {
  ListMyDispositionsQueryDto,
  UpdateMyDispositionRequestDto,
} from './dto/disposition-request.dto.js'
import {
  MyDispositionListResponseDto,
  MyDispositionResponseDto,
} from './dto/disposition-response.dto.js'

@ApiTags('Correspondence My Dispositions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/me/dispositions')
export class MyDispositionController {
  constructor(
    private readonly listUseCase: ListMyDispositionsUseCase,
    private readonly getUseCase: GetMyDispositionUseCase,
    private readonly updateUseCase: UpdateMyDispositionUseCase,
    private readonly downloadFileUseCase: DownloadMyDispositionFileUseCase,
  ) {}

  @Get()
  @RequirePermissions('correspondence-dispositions.read-own')
  @ApiOperation({ summary: 'List dispositions assigned to current user' })
  @ApiResponse({ status: 200, type: MyDispositionListResponseDto })
  async list(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Query() query: ListMyDispositionsQueryDto,
  ): Promise<MyDispositionListResponseDto> {
    const result = await this.listUseCase.execute({
      assigneeUserId: user.id,
      page: query.page,
      limit: query.limit,
      status: query.status,
      search: query.search,
    })
    return MyDispositionListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('correspondence-dispositions.read-own')
  @ApiOperation({ summary: 'Get detail of own assigned disposition' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: MyDispositionResponseDto })
  async findOne(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyDispositionResponseDto> {
    return MyDispositionResponseDto.fromDomain(
      await this.getUseCase.execute(id, user.id),
    )
  }

  @Get(':id/incoming-file')
  @RequirePermissions('correspondence-dispositions.read-own')
  @ApiOperation({
    summary: 'Download attached incoming letter scan for own disposition',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Incoming letter file bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadIncomingFile(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.downloadFileUseCase.execute(id, user.id)
    res.set({
      'Content-Type': file.contentType,
      ...(file.contentLength !== undefined
        ? { 'Content-Length': String(file.contentLength) }
        : {}),
      'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(file.originalName, 'incoming-letter')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
    return new StreamableFile(file.stream)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-dispositions.update-own')
  @ApiOperation({
    summary: 'Update status and completion note on own disposition',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: MyDispositionResponseDto })
  async update(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMyDispositionRequestDto,
  ): Promise<MyDispositionResponseDto> {
    return MyDispositionResponseDto.fromDomain(
      await this.updateUseCase.execute({
        id,
        actorId: user.id,
        status: dto.status,
        completionNote: dto.completionNote,
      }),
    )
  }
}
