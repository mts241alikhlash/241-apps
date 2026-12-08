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
  UseGuards,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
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
import { attachmentDisposition } from '../../../core/http/content-disposition.js'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { ApproveTransferConfirmationUseCase } from '../../application/use-cases/approve-transfer-confirmation/approve-transfer-confirmation.use-case.js'
import { GetTransferConfirmationProofUseCase } from '../../application/use-cases/get-transfer-confirmation-proof/get-transfer-confirmation-proof.use-case.js'
import { ListTransferConfirmationsUseCase } from '../../application/use-cases/list-transfer-confirmations/list-transfer-confirmations.use-case.js'
import { RejectTransferConfirmationUseCase } from '../../application/use-cases/reject-transfer-confirmation/reject-transfer-confirmation.use-case.js'
import {
  ApproveTransferConfirmationRequestDto,
  ListTransferConfirmationsQueryDto,
  RejectTransferConfirmationRequestDto,
} from './dto/transfer-confirmation-request.dto.js'
import {
  TransferConfirmationListResponseDto,
  TransferConfirmationResponseDto,
} from './dto/transfer-confirmation-response.dto.js'

@ApiTags('Finance Transfer Confirmations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-payments/transfer-confirmations')
export class TransferConfirmationController {
  constructor(
    private readonly listConfirmations: ListTransferConfirmationsUseCase,
    private readonly getProof: GetTransferConfirmationProofUseCase,
    private readonly approveConfirmation: ApproveTransferConfirmationUseCase,
    private readonly rejectConfirmation: RejectTransferConfirmationUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'List student transfer confirmations for review' })
  @ApiResponse({ status: 200, type: TransferConfirmationListResponseDto })
  async list(
    @Query() query: ListTransferConfirmationsQueryDto,
  ): Promise<TransferConfirmationListResponseDto> {
    const tz = this.timeZone()
    const result = await this.listConfirmations.execute({
      page: query.page,
      limit: query.limit,
      payerUserId: query.payerUserId,
      status: query.status,
      targetCashAccountId: query.targetCashAccountId,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, tz)
        : undefined,
      toDate: query.toDate ? parseAccountingDate(query.toDate, tz) : undefined,
      search: query.search,
    })
    return TransferConfirmationListResponseDto.fromDomain(result)
  }

  @Get(':id/proof')
  @RequirePermissions('finance-payments.read')
  @ApiOperation({ summary: 'Download transfer confirmation proof file' })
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
    const { proofFile, stream, contentLength } = await this.getProof.execute({
      id,
    })
    res.set({
      'Content-Type': proofFile.mimeType,
      'Content-Length': String(contentLength ?? proofFile.sizeBytes),
      'Content-Disposition': attachmentDisposition(proofFile.originalName),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    return new StreamableFile(stream)
  }

  @Post(':id/approve')
  @RequirePermissions('finance-payments.create')
  @ApiOperation({
    summary:
      'Approve transfer confirmation and post StudentPayment via CreatePaymentUseCase',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: TransferConfirmationResponseDto })
  async approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveTransferConfirmationRequestDto,
  ): Promise<TransferConfirmationResponseDto> {
    const tz = this.timeZone()
    const approved = await this.approveConfirmation.execute({
      id,
      cashAccountId: dto.cashAccountId,
      paymentDate: dto.paymentDate
        ? parseAccountingDate(dto.paymentDate, tz)
        : undefined,
      allocations: dto.allocations?.map((item) => ({
        billId: item.billId,
        billItemId: item.billItemId,
        amountCents: parseRupiahToCents(item.amount),
      })),
      note: dto.note,
      actorId: user.id,
    })
    return TransferConfirmationResponseDto.fromDomain(approved)
  }

  @Post(':id/reject')
  @RequirePermissions('finance-payments.create')
  @ApiOperation({ summary: 'Reject transfer confirmation with reason' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: TransferConfirmationResponseDto })
  async reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectTransferConfirmationRequestDto,
  ): Promise<TransferConfirmationResponseDto> {
    const rejected = await this.rejectConfirmation.execute({
      id,
      rejectionReason: dto.rejectionReason,
      actorId: user.id,
    })
    return TransferConfirmationResponseDto.fromDomain(rejected)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
