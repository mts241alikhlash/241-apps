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
import {
  RequireAnyPermission,
  RequirePermissions,
} from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { UPLOAD_LIMITS } from '@mts241alikhlash/nest-core/upload'
import { CreateSignerUseCase } from '../../application/use-cases/create-signer/create-signer.use-case.js'
import { DeleteSignerUseCase } from '../../application/use-cases/delete-signer/delete-signer.use-case.js'
import { DownloadSignerSignatureUseCase } from '../../application/use-cases/download-signer-signature/download-signer-signature.use-case.js'
import { ListSignersUseCase } from '../../application/use-cases/list-signers/list-signers.use-case.js'
import { UpdateSignerUseCase } from '../../application/use-cases/update-signer/update-signer.use-case.js'
import { UploadSignerSignatureUseCase } from '../../application/use-cases/upload-signer-signature/upload-signer-signature.use-case.js'
import { CorrespondenceSignerResponseDto } from './dto/correspondence-signer-response.dto.js'
import {
  CreateSignerRequestDto,
  ListSignersQueryDto,
  UpdateSignerRequestDto,
} from './dto/signer-request.dto.js'

@ApiTags('Correspondence Signers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/signers')
export class SignerController {
  constructor(
    private readonly listSignersUseCase: ListSignersUseCase,
    private readonly createSignerUseCase: CreateSignerUseCase,
    private readonly updateSignerUseCase: UpdateSignerUseCase,
    private readonly deleteSignerUseCase: DeleteSignerUseCase,
    private readonly uploadSignerSignatureUseCase: UploadSignerSignatureUseCase,
    private readonly downloadSignerSignatureUseCase: DownloadSignerSignatureUseCase,
  ) {}

  @Get()
  @RequireAnyPermission(
    'correspondence-settings.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'List correspondence signers' })
  @ApiResponse({ status: 200, type: [CorrespondenceSignerResponseDto] })
  async list(
    @Query() query: ListSignersQueryDto,
  ): Promise<CorrespondenceSignerResponseDto[]> {
    const signers = await this.listSignersUseCase.execute({
      includeInactive: query.includeInactive,
    })
    return signers.map((signer) =>
      CorrespondenceSignerResponseDto.fromDomain(signer),
    )
  }

  @Post()
  @RequirePermissions('correspondence-settings.manage')
  @ApiOperation({ summary: 'Create a correspondence signer' })
  @ApiResponse({ status: 201, type: CorrespondenceSignerResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSignerRequestDto,
  ): Promise<CorrespondenceSignerResponseDto> {
    const created = await this.createSignerUseCase.execute({
      actorId: user.id,
      employeeId: dto.employeeId,
      userId: dto.userId,
      name: dto.name,
      title: dto.title,
      nip: dto.nip,
      isDefault: dto.isDefault,
      isActive: dto.isActive,
    })
    return CorrespondenceSignerResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-settings.manage')
  @ApiOperation({ summary: 'Update a correspondence signer' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CorrespondenceSignerResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSignerRequestDto,
  ): Promise<CorrespondenceSignerResponseDto> {
    const updated = await this.updateSignerUseCase.execute({
      id,
      actorId: user.id,
      employeeId: dto.employeeId,
      userId: dto.userId,
      name: dto.name,
      title: dto.title,
      nip: dto.nip,
      isDefault: dto.isDefault,
      isActive: dto.isActive,
    })
    return CorrespondenceSignerResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-settings.manage')
  @ApiOperation({ summary: 'Soft-delete a correspondence signer' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Signer deleted' })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteSignerUseCase.execute(id, user.id)
  }

  @Post(':id/signature')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-settings.manage')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({ summary: 'Upload signer signature image' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, type: CorrespondenceSignerResponseDto })
  async uploadSignature(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<CorrespondenceSignerResponseDto> {
    const updated = await this.uploadSignerSignatureUseCase.execute({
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
    return CorrespondenceSignerResponseDto.fromDomain(updated)
  }

  @Get(':id/signature')
  @RequireAnyPermission(
    'correspondence-settings.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'Stream signer signature image' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Signature image bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadSignature(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const signature = await this.downloadSignerSignatureUseCase.execute(id)
    res.set({
      'Content-Type': signature.contentType,
      ...(signature.contentLength !== undefined
        ? { 'Content-Length': String(signature.contentLength) }
        : {}),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
    return new StreamableFile(signature.stream)
  }
}
