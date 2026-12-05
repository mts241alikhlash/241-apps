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
import { DownloadCashTransactionProofUseCase } from '../../application/use-cases/download-cash-transaction-proof/download-cash-transaction-proof.use-case.js'
import { UploadCashTransactionProofUseCase } from '../../application/use-cases/upload-cash-transaction-proof/upload-cash-transaction-proof.use-case.js'
import { attachmentDisposition } from '../../../core/http/content-disposition.js'
import { CashTransactionResponseDto } from './dto/cash-transaction-response.dto.js'

@ApiTags('Finance Cash Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-transactions')
export class CashTransactionProofController {
  constructor(
    private readonly uploadProofUseCase: UploadCashTransactionProofUseCase,
    private readonly downloadProofUseCase: DownloadCashTransactionProofUseCase,
  ) {}

  @Get(':id/proof')
  @RequirePermissions('finance-transactions.read')
  @ApiOperation({ summary: 'Download transaction proof attachment' })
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
  @RequirePermissions('finance-transactions.create')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({ summary: 'Attach or replace proof file (PDF, JPG, PNG)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, type: CashTransactionResponseDto })
  async uploadProof(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<CashTransactionResponseDto> {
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
    return CashTransactionResponseDto.fromDomain(updated)
  }
}
