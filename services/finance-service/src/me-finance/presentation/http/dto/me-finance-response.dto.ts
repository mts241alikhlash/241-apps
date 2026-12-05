import { ApiProperty } from '@nestjs/swagger'
import { StudentPaymentResponseDto } from '../../../../payment/presentation/http/dto/payment-response.dto.js'
import { StudentSavingsTransactionResponseDto } from '../../../../savings/presentation/http/dto/savings-response.dto.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  MeFinanceSummary,
  MeSavingsMeta,
  MeSavingsResult,
} from '../../../domain/entities/me-finance.entity.js'

export class MeFinanceSummaryResponseDto {
  @ApiProperty({ example: 1200000 })
  runningInstallmentRemaining!: number

  @ApiProperty({ example: 150000 })
  overdueAmount!: number

  @ApiProperty({ example: 1350000 })
  totalRemaining!: number

  @ApiProperty({ type: Number, example: 2 })
  unpaidBillCount!: number

  @ApiProperty({ example: 300000 })
  totalPaidAmount!: number

  @ApiProperty({ type: Number, example: 1 })
  paymentCount!: number

  @ApiProperty({ type: () => [StudentPaymentResponseDto] })
  recentPayments!: StudentPaymentResponseDto[]

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  savingsAccountId!: string | null

  @ApiProperty({ example: 250000 })
  savingsBalance!: number

  static fromDomain(summary: MeFinanceSummary): MeFinanceSummaryResponseDto {
    const dto = new MeFinanceSummaryResponseDto()
    dto.runningInstallmentRemaining = centsToNumber(
      summary.runningInstallmentRemainingCents,
    )
    dto.overdueAmount = centsToNumber(summary.overdueAmountCents)
    dto.totalRemaining = centsToNumber(summary.totalRemainingCents)
    dto.unpaidBillCount = summary.unpaidBillCount
    dto.totalPaidAmount = centsToNumber(summary.totalPaidAmountCents)
    dto.paymentCount = summary.paymentCount
    dto.recentPayments = summary.recentPayments.map((payment) =>
      StudentPaymentResponseDto.fromDomain(payment),
    )
    dto.savingsAccountId = summary.savingsAccountId
    dto.savingsBalance = centsToNumber(summary.savingsBalanceCents)
    return dto
  }
}

export class MeSavingsMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  accountId!: string | null
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ type: Number }) currentBalance!: number
  @ApiProperty() isActive!: boolean

  static fromDomain(meta: MeSavingsMeta): MeSavingsMetaDto {
    const dto = new MeSavingsMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    dto.accountId = meta.accountId
    dto.userId = meta.userId
    dto.currentBalance = centsToNumber(meta.currentBalanceCents)
    dto.isActive = meta.isActive
    return dto
  }
}

export class MeSavingsListResponseDto {
  @ApiProperty({ type: () => [StudentSavingsTransactionResponseDto] })
  data!: StudentSavingsTransactionResponseDto[]

  @ApiProperty({ type: () => MeSavingsMetaDto })
  meta!: MeSavingsMetaDto

  static fromDomain(result: MeSavingsResult): MeSavingsListResponseDto {
    const dto = new MeSavingsListResponseDto()
    dto.data = result.data.map((row) =>
      StudentSavingsTransactionResponseDto.fromDomain(row),
    )
    dto.meta = MeSavingsMetaDto.fromDomain(result.meta)
    return dto
  }
}
