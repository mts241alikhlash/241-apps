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
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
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
import { UPLOAD_LIMITS } from '@mts241alikhlash/nest-core/upload'
import { sanitizeDownloadFilename } from '../../../shared/presentation/http/download-filename.js'
import { CreateIncomingLetterUseCase } from '../../application/use-cases/create-incoming-letter/create-incoming-letter.use-case.js'
import { DeleteIncomingLetterUseCase } from '../../application/use-cases/delete-incoming-letter/delete-incoming-letter.use-case.js'
import { DownloadIncomingFileUseCase } from '../../application/use-cases/download-incoming-file/download-incoming-file.use-case.js'
import { GetIncomingLetterUseCase } from '../../application/use-cases/get-incoming-letter/get-incoming-letter.use-case.js'
import { ListIncomingLettersUseCase } from '../../application/use-cases/list-incoming-letters/list-incoming-letters.use-case.js'
import { UpdateIncomingLetterUseCase } from '../../application/use-cases/update-incoming-letter/update-incoming-letter.use-case.js'
import { UploadIncomingFileUseCase } from '../../application/use-cases/upload-incoming-file/upload-incoming-file.use-case.js'
import {
  CreateIncomingLetterRequestDto,
  ListIncomingLettersQueryDto,
  UpdateIncomingLetterRequestDto,
} from './dto/incoming-letter-request.dto.js'
import {
  IncomingLetterListResponseDto,
  IncomingLetterResponseDto,
} from './dto/incoming-letter-response.dto.js'

@ApiTags('Correspondence Incoming Letters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/incoming-letters')
export class IncomingLetterController {
  constructor(
    private readonly listUseCase: ListIncomingLettersUseCase,
    private readonly getUseCase: GetIncomingLetterUseCase,
    private readonly createUseCase: CreateIncomingLetterUseCase,
    private readonly updateUseCase: UpdateIncomingLetterUseCase,
    private readonly deleteUseCase: DeleteIncomingLetterUseCase,
    private readonly uploadFileUseCase: UploadIncomingFileUseCase,
    private readonly downloadFileUseCase: DownloadIncomingFileUseCase,
  ) {}

  @Get()
  @RequirePermissions('correspondence-incoming.read')
  @ApiOperation({ summary: 'List incoming letters (paginated)' })
  @ApiResponse({ status: 200, type: IncomingLetterListResponseDto })
  async list(
    @Query() query: ListIncomingLettersQueryDto,
  ): Promise<IncomingLetterListResponseDto> {
    const result = await this.listUseCase.execute({
      page: query.page,
      limit: query.limit,
      year: query.year,
      urgency: query.urgency,
      dispositionStatus: query.dispositionStatus,
      search: query.search,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    })
    return IncomingLetterListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('correspondence-incoming.read')
  @ApiOperation({ summary: 'Get incoming letter detail with dispositions' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: IncomingLetterResponseDto })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IncomingLetterResponseDto> {
    return IncomingLetterResponseDto.fromDomain(
      await this.getUseCase.execute(id),
    )
  }

  @Post()
  @RequirePermissions('correspondence-incoming.create')
  @ApiOperation({
    summary: 'Record an incoming letter with atomic agenda number',
  })
  @ApiResponse({ status: 201, type: IncomingLetterResponseDto })
  async create(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Body() dto: CreateIncomingLetterRequestDto,
  ): Promise<IncomingLetterResponseDto> {
    const created = await this.createUseCase.execute({
      actorId: user.id,
      originLetterNumber: dto.originLetterNumber,
      letterDate: dto.letterDate,
      receivedDate: dto.receivedDate,
      senderName: dto.senderName,
      subject: dto.subject,
      urgency: dto.urgency,
      summary: dto.summary,
    })
    return IncomingLetterResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-incoming.update')
  @ApiOperation({ summary: 'Update incoming letter metadata' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: IncomingLetterResponseDto })
  async update(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIncomingLetterRequestDto,
  ): Promise<IncomingLetterResponseDto> {
    const updated = await this.updateUseCase.execute({
      id,
      actorId: user.id,
      originLetterNumber: dto.originLetterNumber,
      letterDate: dto.letterDate,
      receivedDate: dto.receivedDate,
      senderName: dto.senderName,
      subject: dto.subject,
      urgency: dto.urgency,
      summary: dto.summary,
    })
    return IncomingLetterResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-incoming.delete')
  @ApiOperation({ summary: 'Soft-delete an incoming letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Incoming letter deleted' })
  async remove(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteUseCase.execute(id, user.id)
  }

  @Post(':id/file')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-incoming.update')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({ summary: 'Upload scanned PDF or image for incoming letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, type: IncomingLetterResponseDto })
  async uploadFile(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<IncomingLetterResponseDto> {
    const updated = await this.uploadFileUseCase.execute({
      id,
      actorId: user.id,
      file: file
        ? {
            buffer: file.buffer,
            size: file.size,
            originalName: file.originalname,
          }
        : undefined,
    })
    return IncomingLetterResponseDto.fromDomain(updated)
  }

  @Get(':id/file')
  @RequirePermissions('correspondence-incoming.read')
  @ApiOperation({ summary: 'Download or preview incoming letter scan file' })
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
  async downloadFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.downloadFileUseCase.execute(id)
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
}
