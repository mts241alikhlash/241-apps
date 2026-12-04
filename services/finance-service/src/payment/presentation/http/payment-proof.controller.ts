import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { UPLOAD_LIMITS } from '@mts241alikhlash/nest-core/upload'
import { attachmentDisposition } from '../../../core/http/content-disposition.js'
import { DownloadPaymentProofUseCase } from '../../application/use-cases/download-payment-proof/download-payment-proof.use-case.js'
import { UploadPaymentProofUseCase } from '../../application/use-cases/upload-payment-proof/upload-payment-proof.use-case.js'
import { StudentPaymentResponseDto } from './dto/payment-response.dto.js'

@ApiTags('Finance Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-payments')
export class PaymentProofController {
  constructor(
    private readonly uploadProofUseCase: UploadPaymentProofUseCase,
    private readonly downloadProofUseCase: DownloadPaymentProofUseCase,
  ) {}

  @Get(':id/proof')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'Download payment proof attachment' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Proof file bytes',
    content: {
      'application/octet-stream': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async downloadProof(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { proofFile, stream, contentLength } =
      await this.downloadProofUseCase.execute(id)
    res.set({
      'Content-Type': proofFile.mimeType,
      'Content-Length': String(contentLength ?? proofFile.sizeBytes),
      'Content-Disposition': attachmentDisposition(proofFile.originalName),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    return new StreamableFile(stream)
  }

  @Put(':id/proof')
  @RequirePermissions('finance-payments.create')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({
    summary: 'Attach or replace payment proof file (PDF/JPG/PNG)',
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
  @ApiResponse({ status: 200, type: StudentPaymentResponseDto })
  async uploadProof(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<StudentPaymentResponseDto> {
    const updated = await this.uploadProofUseCase.execute({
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
    return StudentPaymentResponseDto.fromDomain(updated)
  }
}
