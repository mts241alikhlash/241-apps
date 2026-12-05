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
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { AdjustBillUseCase } from '../../application/use-cases/adjust-bill/adjust-bill.use-case.js'
import { VoidBillUseCase } from '../../application/use-cases/void-bill/void-bill.use-case.js'
import {
  AdjustBillRequestDto,
  VoidBillRequestDto,
} from './dto/bill-request.dto.js'
import { StudentBillResponseDto } from './dto/bill-response.dto.js'

@ApiTags('Finance Bills')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-bills')
export class BillWorkflowController {
  constructor(
    private readonly adjustBill: AdjustBillUseCase,
    private readonly voidBill: VoidBillUseCase,
    private readonly config: ConfigService,
  ) {}

  @Post(':id/adjust')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-bills.adjust')
  @ApiOperation({ summary: 'Apply a WAIVER or WRITEOFF to a bill item' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentBillResponseDto })
  async adjust(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdjustBillRequestDto,
  ): Promise<StudentBillResponseDto> {
    const tz = this.timeZone()
    const updated = await this.adjustBill.execute({
      id,
      kind: dto.kind,
      itemId: dto.itemId,
      amountCents: parseRupiahToCents(dto.amount),
      reason: dto.reason,
      adjustmentDate: dto.adjustmentDate
        ? parseAccountingDate(dto.adjustmentDate, tz)
        : undefined,
      actorId: user.id,
    })
    return StudentBillResponseDto.fromDomain(updated)
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-bills.void')
  @ApiOperation({ summary: 'Void an unpaid bill via journal reversal' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentBillResponseDto })
  async void(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidBillRequestDto,
  ): Promise<StudentBillResponseDto> {
    const tz = this.timeZone()
    const voided = await this.voidBill.execute({
      id,
      voidReason: dto.voidReason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, tz)
        : undefined,
      actorId: user.id,
    })
    return StudentBillResponseDto.fromDomain(voided)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
