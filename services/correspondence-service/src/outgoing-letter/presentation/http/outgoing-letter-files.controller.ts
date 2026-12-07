import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { DownloadOutgoingArchiveFileUseCase } from '../../application/use-cases/download-outgoing-archive-file/download-outgoing-archive-file.use-case.js'
import { DownloadOutgoingSnapshotAssetUseCase } from '../../application/use-cases/download-outgoing-snapshot-asset/download-outgoing-snapshot-asset.use-case.js'
import { UploadOutgoingArchiveFileUseCase } from '../../application/use-cases/upload-outgoing-archive-file/upload-outgoing-archive-file.use-case.js'
import { SNAPSHOT_ASSET_SLOTS } from '../../domain/entities/outgoing-letter.entity.js'
import { OutgoingLetterResponseDto } from './dto/outgoing-letter-response.dto.js'

function sanitizeDownloadFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? ''
  const cleaned = base
    .replace(/[\r\n\t"\\]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim()
  return cleaned || 'archive'
}

@ApiTags('Correspondence Outgoing Letters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/outgoing-letters')
export class OutgoingLetterFilesController {
  constructor(
    private readonly uploadArchiveUseCase: UploadOutgoingArchiveFileUseCase,
    private readonly downloadArchiveUseCase: DownloadOutgoingArchiveFileUseCase,
    private readonly downloadSnapshotAssetUseCase: DownloadOutgoingSnapshotAssetUseCase,
  ) {}

  @Post(':id/archive-file')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-letters.update')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({
    summary: 'Upload scanned PDF or image archive file for letter',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, type: OutgoingLetterResponseDto })
  async uploadArchiveFile(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<OutgoingLetterResponseDto> {
    const updated = await this.uploadArchiveUseCase.execute({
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
    return OutgoingLetterResponseDto.fromDomain(updated)
  }

  @Get(':id/archive-file')
  @RequirePermissions('correspondence-letters.read')
  @ApiOperation({ summary: 'Download outgoing letter archive file' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Archive file bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadArchiveFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.downloadArchiveUseCase.execute(id)
    res.set({
      'Content-Type': file.contentType,
      ...(file.contentLength !== undefined
        ? { 'Content-Length': String(file.contentLength) }
        : {}),
      'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(file.originalName)}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
    return new StreamableFile(file.stream)
  }

  @Get(':id/snapshot-asset/:slot')
  @RequirePermissions('correspondence-letters.read')
  @ApiOperation({
    summary: 'Stream outgoing letter letterhead or signer snapshot asset',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'slot', enum: SNAPSHOT_ASSET_SLOTS })
  @ApiResponse({
    status: 200,
    description: 'Snapshot asset image bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadSnapshotAsset(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('slot') slot: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const asset = await this.downloadSnapshotAssetUseCase.execute(id, slot)
    res.set({
      'Content-Type': asset.contentType,
      ...(asset.contentLength !== undefined
        ? { 'Content-Length': String(asset.contentLength) }
        : {}),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
    return new StreamableFile(asset.stream)
  }
}
