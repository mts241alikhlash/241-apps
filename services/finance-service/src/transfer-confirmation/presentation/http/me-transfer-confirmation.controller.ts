import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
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
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { CreateMeTransferConfirmationUseCase } from '../../application/use-cases/create-me-transfer-confirmation/create-me-transfer-confirmation.use-case.js'
import { GetTransferConfirmationProofUseCase } from '../../application/use-cases/get-transfer-confirmation-proof/get-transfer-confirmation-proof.use-case.js'
import { ListMeBankAccountsUseCase } from '../../application/use-cases/list-me-bank-accounts/list-me-bank-accounts.use-case.js'
import { ListTransferConfirmationsUseCase } from '../../application/use-cases/list-transfer-confirmations/list-transfer-confirmations.use-case.js'
import {
  CreateMeTransferConfirmationRequestDto,
  ListMeTransferConfirmationsQueryDto,
} from './dto/transfer-confirmation-request.dto.js'
import {
  MeBankAccountResponseDto,
  TransferConfirmationListResponseDto,
  TransferConfirmationResponseDto,
} from './dto/transfer-confirmation-response.dto.js'

@ApiTags('My Finance (Student Self-Service)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me/finance')
export class MeTransferConfirmationController {
  constructor(
    private readonly listBankAccountsUseCase: ListMeBankAccountsUseCase,
    private readonly listConfirmationsUseCase: ListTransferConfirmationsUseCase,
    private readonly createConfirmationUseCase: CreateMeTransferConfirmationUseCase,
    private readonly getProofUseCase: GetTransferConfirmationProofUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('bank-accounts')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({ summary: 'List active school bank accounts for transfer' })
  @ApiResponse({ status: 200, type: [MeBankAccountResponseDto] })
  async listBankAccounts(): Promise<MeBankAccountResponseDto[]> {
    const accounts = await this.listBankAccountsUseCase.execute()
    return accounts.map((account) =>
      MeBankAccountResponseDto.fromDomain(account),
    )
  }

  @Get('transfer-confirmations')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({ summary: 'List own transfer confirmation submissions' })
  @ApiResponse({ status: 200, type: TransferConfirmationListResponseDto })
  async listTransferConfirmations(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListMeTransferConfirmationsQueryDto,
  ): Promise<TransferConfirmationListResponseDto> {
    const result = await this.listConfirmationsUseCase.execute({
      page: query.page,
      limit: query.limit,
      payerUserId: user.id,
      status: query.status,
    })
    return TransferConfirmationListResponseDto.fromDomain(result)
  }

  @Post('transfer-confirmations')
  @RequirePermissions('finance-bills.read-own')
  @UseInterceptors(FileInterceptor('file', { limits: UPLOAD_LIMITS }))
  @ApiOperation({
    summary: 'Submit transfer confirmation with proof file (PDF/JPG/PNG)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['targetCashAccountId', 'transferDate', 'items', 'file'],
      properties: {
        targetCashAccountId: { type: 'string', format: 'uuid' },
        transferDate: { type: 'string', example: '2026-12-07' },
        items: {
          type: 'string',
          description: 'JSON array of { billId, billItemId, amount }',
        },
        note: { type: 'string', nullable: true },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 201, type: TransferConfirmationResponseDto })
  async createTransferConfirmation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMeTransferConfirmationRequestDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<TransferConfirmationResponseDto> {
    const tz = this.timeZone()
    const created = await this.createConfirmationUseCase.execute({
      payerUserId: user.id,
      targetCashAccountId: dto.targetCashAccountId,
      transferDate: parseAccountingDate(dto.transferDate, tz),
      items: dto.items.map((item) => ({
        billId: item.billId,
        billItemId: item.billItemId,
        amountCents: parseRupiahToCents(item.amount),
      })),
      note: dto.note,
      file: file
        ? {
            buffer: file.buffer,
            size: file.size,
            originalName: file.originalname,
          }
        : undefined,
    })
    return TransferConfirmationResponseDto.fromDomain(created)
  }

  @Get('transfer-confirmations/:id/proof')
  @RequirePermissions('finance-bills.read-own')
  @ApiOperation({
    summary:
      'Download own transfer confirmation proof file (404 if owned by another user)',
  })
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
  async downloadOwnProof(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { proofFile, stream, contentLength } =
      await this.getProofUseCase.execute({ id, ownerUserId: user.id })
    res.set({
      'Content-Type': proofFile.mimeType,
      'Content-Length': String(contentLength ?? proofFile.sizeBytes),
      'Content-Disposition': attachmentDisposition(proofFile.originalName),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    return new StreamableFile(stream)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
