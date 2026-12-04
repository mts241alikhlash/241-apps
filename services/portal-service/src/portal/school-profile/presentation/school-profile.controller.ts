import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Response } from 'express'
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { UPLOAD_LIMITS } from '@mts241alikhlash/nest-core/upload'
import {
  ACCEPTED_IMAGE_FORMATS_LABEL,
  IMAGE_UPLOAD_MIME_TYPES,
} from '../../../platform/file/constants/file-upload.constants.js'
import { PortalFileResponseDto } from '../../../platform/file/dto/response/file-api-response.dto.js'
import { UploadFileUseCase } from '../../../platform/file/use-cases/upload-file.use-case.js'
import { AppKey } from '../../../shared/domain/enums/app-key.enum.js'
import { SaveSchoolProfileDraftDto } from '../dto/request/save-school-profile-draft.dto.js'
import { AdminSchoolProfileResponseDto } from '../dto/response/school-profile-response.dto.js'
import { DiscardSchoolProfileDraftUseCase } from '../use-cases/discard-school-profile-draft.use-case.js'
import { GetAdminProfileMediaUseCase } from '../use-cases/get-admin-profile-media.use-case.js'
import { GetAdminSchoolProfileUseCase } from '../use-cases/get-admin-school-profile.use-case.js'
import { PublishSchoolProfileUseCase } from '../use-cases/publish-school-profile.use-case.js'
import { SaveSchoolProfileDraftUseCase } from '../use-cases/save-school-profile-draft.use-case.js'

@ApiTags('Portal — Homepage')
@ApiBearerAuth()
@Controller('portal/school-profile')
export class SchoolProfileController {
  constructor(
    private readonly getAdminSchoolProfileUseCase: GetAdminSchoolProfileUseCase,
    private readonly saveSchoolProfileDraftUseCase: SaveSchoolProfileDraftUseCase,
    private readonly publishSchoolProfileUseCase: PublishSchoolProfileUseCase,
    private readonly discardSchoolProfileDraftUseCase: DiscardSchoolProfileDraftUseCase,
    private readonly getAdminProfileMediaUseCase: GetAdminProfileMediaUseCase,
    private readonly uploadFileUseCase: UploadFileUseCase,
  ) {}

  @Get()
  @RequirePermissions('portal-settings.read')
  @ApiOperation({
    summary: 'Get school profile draft, published, defaults, and live snapshot',
  })
  @ApiResponse({ status: 200, type: AdminSchoolProfileResponseDto })
  async get(): Promise<AdminSchoolProfileResponseDto> {
    return AdminSchoolProfileResponseDto.fromDomain(
      await this.getAdminSchoolProfileUseCase.execute(),
    )
  }

  @Put('draft')
  @RequirePermissions('portal-settings.update')
  @ApiOperation({ summary: 'Save school profile editorial draft' })
  @ApiResponse({ status: 200, type: AdminSchoolProfileResponseDto })
  async saveDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveSchoolProfileDraftDto,
  ): Promise<AdminSchoolProfileResponseDto> {
    return AdminSchoolProfileResponseDto.fromDomain(
      await this.saveSchoolProfileDraftUseCase.execute(dto.toInput(), user.id),
    )
  }

  @Post('publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('portal-settings.update')
  @ApiOperation({ summary: 'Publish the current school profile draft' })
  @ApiResponse({ status: 200, type: AdminSchoolProfileResponseDto })
  @ApiResponse({
    status: 409,
    description: 'No draft to publish or concurrent modification',
  })
  async publish(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AdminSchoolProfileResponseDto> {
    return AdminSchoolProfileResponseDto.fromDomain(
      await this.publishSchoolProfileUseCase.execute(user.id),
    )
  }

  @Post('discard')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('portal-settings.update')
  @ApiOperation({ summary: 'Discard unpublished school profile draft' })
  @ApiResponse({ status: 200, type: AdminSchoolProfileResponseDto })
  async discard(): Promise<AdminSchoolProfileResponseDto> {
    return AdminSchoolProfileResponseDto.fromDomain(
      await this.discardSchoolProfileDraftUseCase.execute(),
    )
  }

  @Post('images')
  @RequirePermissions('portal-settings.update')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload an image for the school profile' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: PortalFileResponseDto })
  async uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<PortalFileResponseDto> {
    if (!file) {
      throw new BadRequestException('File is required')
    }
    return PortalFileResponseDto.fromDomain(
      await this.uploadFileUseCase.execute(
        file,
        AppKey.PORTAL,
        undefined,
        user.id,
        IMAGE_UPLOAD_MIME_TYPES,
        ACCEPTED_IMAGE_FORMATS_LABEL,
      ),
    )
  }

  @Get('media/:fileId')
  @RequirePermissions('portal-settings.read')
  @ApiParam({ name: 'fileId', format: 'uuid' })
  @ApiQuery({ name: 'variant', required: false, enum: ['preview'] })
  @ApiOperation({
    summary: 'Stream school profile media referenced in draft or published',
  })
  @ApiOkResponse({
    description: 'The image bytes with their stored content type',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'No such file or not referenced by school profile',
  })
  async findMedia(
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Res({ passthrough: true }) res: Response,
    @Query('variant') variant?: string,
  ): Promise<StreamableFile> {
    const media = await this.getAdminProfileMediaUseCase.execute(
      fileId,
      variant,
    )
    res.set({
      'Content-Type': media.mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      ...(media.contentLength !== null
        ? { 'Content-Length': String(media.contentLength) }
        : {}),
    })
    return new StreamableFile(media.stream)
  }
}
