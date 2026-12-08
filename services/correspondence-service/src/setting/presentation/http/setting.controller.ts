import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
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
import { DownloadSettingAssetUseCase } from '../../application/use-cases/download-setting-asset/download-setting-asset.use-case.js'
import { GetSettingUseCase } from '../../application/use-cases/get-setting/get-setting.use-case.js'
import { UpdateSettingUseCase } from '../../application/use-cases/update-setting/update-setting.use-case.js'
import { UploadSettingAssetUseCase } from '../../application/use-cases/upload-setting-asset/upload-setting-asset.use-case.js'
import { SETTING_ASSET_SLOTS } from '../../domain/entities/correspondence-setting.entity.js'
import { CorrespondenceSettingResponseDto } from './dto/correspondence-setting-response.dto.js'
import { UpdateSettingRequestDto } from './dto/update-setting-request.dto.js'

@ApiTags('Correspondence Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/settings')
export class SettingController {
  constructor(
    private readonly getSettingUseCase: GetSettingUseCase,
    private readonly updateSettingUseCase: UpdateSettingUseCase,
    private readonly uploadSettingAssetUseCase: UploadSettingAssetUseCase,
    private readonly downloadSettingAssetUseCase: DownloadSettingAssetUseCase,
  ) {}

  @Get()
  @RequireAnyPermission(
    'correspondence-settings.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'Get correspondence letterhead settings' })
  @ApiResponse({ status: 200, type: CorrespondenceSettingResponseDto })
  async getSetting(): Promise<CorrespondenceSettingResponseDto> {
    const setting = await this.getSettingUseCase.execute()
    return CorrespondenceSettingResponseDto.fromDomain(setting)
  }

  @Put()
  @RequirePermissions('correspondence-settings.manage')
  @ApiOperation({ summary: 'Update correspondence letterhead settings' })
  @ApiResponse({ status: 200, type: CorrespondenceSettingResponseDto })
  async updateSetting(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSettingRequestDto,
  ): Promise<CorrespondenceSettingResponseDto> {
    const updated = await this.updateSettingUseCase.execute({
      actorId: user.id,
      institutionCode: dto.institutionCode,
      defaultCity: dto.defaultCity,
      arabicInstitutionName: dto.arabicInstitutionName,
      institutionTitle: dto.institutionTitle,
      addressLines: dto.addressLines,
      phone: dto.phone,
      email: dto.email,
      accreditationBar: dto.accreditationBar,
      closingMottoArabic: dto.closingMottoArabic,
      defaultNumberPattern: dto.defaultNumberPattern,
    })
    return CorrespondenceSettingResponseDto.fromDomain(updated)
  }

  @Post('assets/:slot')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-settings.manage')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({ summary: 'Upload letterhead logo, stamp, or basmalah image' })
  @ApiParam({ name: 'slot', enum: SETTING_ASSET_SLOTS })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, type: CorrespondenceSettingResponseDto })
  async uploadAsset(
    @CurrentUser() user: AuthenticatedUser,
    @Param('slot') slot: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<CorrespondenceSettingResponseDto> {
    const updated = await this.uploadSettingAssetUseCase.execute({
      slot,
      actorId: user.id,
      file: file
        ? {
            buffer: file.buffer,
            size: file.size,
            originalName: file.originalname,
          }
        : undefined,
    })
    return CorrespondenceSettingResponseDto.fromDomain(updated)
  }

  @Get('assets/:slot')
  @RequireAnyPermission(
    'correspondence-settings.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'Stream active letterhead asset image' })
  @ApiParam({ name: 'slot', enum: SETTING_ASSET_SLOTS })
  @ApiResponse({
    status: 200,
    description: 'Asset image bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadAsset(
    @Param('slot') slot: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const asset = await this.downloadSettingAssetUseCase.execute(slot)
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
