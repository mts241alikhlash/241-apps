import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { VoidPaymentUseCase } from '../../application/use-cases/void-payment/void-payment.use-case.js'
import { VoidPaymentRequestDto } from './dto/payment-request.dto.js'
import { StudentPaymentResponseDto } from './dto/payment-response.dto.js'

@ApiTags('Finance Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-payments')
export class PaymentWorkflowController {
  constructor(
    private readonly voidPayment: VoidPaymentUseCase,
    private readonly config: ConfigService,
  ) {}

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-payments.void')
  @ApiOperation({
    summary: 'Void a payment, reverse BILL_PAYMENT journal, and restore bills',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentPaymentResponseDto })
  async void(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidPaymentRequestDto,
  ): Promise<StudentPaymentResponseDto> {
    const tz = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const voided = await this.voidPayment.execute({
      id,
      voidReason: dto.voidReason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, tz)
        : undefined,
      actorId: user.id,
    })
    return StudentPaymentResponseDto.fromDomain(voided)
  }
}
