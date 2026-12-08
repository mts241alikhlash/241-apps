import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import {
  PAYER_KINDS,
  type PayerKind,
  TRANSFER_CONFIRMATION_STATUSES,
  type TransferConfirmationStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  TransferConfirmationItemRecord,
  TransferConfirmationProofFileRecord,
  TransferConfirmationRecord,
} from '../../../domain/entities/transfer-confirmation.entity.js'

export class MeBankAccountResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() code!: string
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) bankName!: string | null
  @ApiProperty({ type: String, nullable: true }) accountNumber!: string | null
  @ApiProperty({ type: String, nullable: true }) accountHolder!: string | null
  @ApiProperty({ type: Boolean }) isDefault!: boolean

  static fromDomain(entity: CashAccount): MeBankAccountResponseDto {
    const dto = new MeBankAccountResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.bankName = entity.bankName
    dto.accountNumber = entity.accountNumber
    dto.accountHolder = entity.accountHolder
    dto.isDefault = entity.isDefault
    return dto
  }
}

export class TransferConfirmationProofFileResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() originalName!: string
  @ApiProperty() mimeType!: string
  @ApiProperty({ type: Number }) sizeBytes!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(
    file: TransferConfirmationProofFileRecord,
  ): TransferConfirmationProofFileResponseDto {
    const dto = new TransferConfirmationProofFileResponseDto()
    dto.id = file.id
    dto.originalName = file.originalName
    dto.mimeType = file.mimeType
    dto.sizeBytes = file.sizeBytes
    dto.createdAt = file.createdAt.toISOString()
    return dto
  }
}

export class TransferConfirmationItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ example: 'INV-202612-0001' }) billNumber!: string
  @ApiProperty({ format: 'uuid' }) billItemId!: string
  @ApiProperty() billItemDescription!: string
  @ApiProperty({ example: 150000 }) amount!: number

  static fromDomain(
    item: TransferConfirmationItemRecord,
  ): TransferConfirmationItemResponseDto {
    const dto = new TransferConfirmationItemResponseDto()
    dto.id = item.id
    dto.billId = item.billId
    dto.billNumber = item.billNumber
    dto.billItemId = item.billItemId
    dto.billItemDescription = item.billItemDescription
    dto.amount = centsToNumber(item.amountCents)
    return dto
  }
}

export class TransferConfirmationResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'TRF-202612-0001' }) confirmationNumber!: string
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ enum: PAYER_KINDS, nullable: true })
  payerKind!: PayerKind | null
  @ApiProperty() payerName!: string
  @ApiProperty() payerCode!: string
  @ApiProperty({ format: 'uuid' }) targetCashAccountId!: string
  @ApiProperty() targetCashAccountName!: string
  @ApiProperty({ type: String, nullable: true }) targetBankName!: string | null
  @ApiProperty({ type: String, nullable: true })
  targetAccountNumber!: string | null
  @ApiProperty({ format: 'date-time' }) transferDate!: string
  @ApiProperty({ example: 250000 }) amount!: number
  @ApiProperty({ format: 'uuid' }) proofFileId!: string
  @ApiProperty({ type: () => TransferConfirmationProofFileResponseDto })
  proofFile!: TransferConfirmationProofFileResponseDto
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ enum: TRANSFER_CONFIRMATION_STATUSES })
  status!: TransferConfirmationStatus
  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reviewedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentPaymentId!: string | null
  @ApiProperty({ type: String, nullable: true })
  studentPaymentReceiptNumber!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ type: () => [TransferConfirmationItemResponseDto] })
  items!: TransferConfirmationItemResponseDto[]

  static fromDomain(
    entity: TransferConfirmationRecord,
  ): TransferConfirmationResponseDto {
    const dto = new TransferConfirmationResponseDto()
    dto.id = entity.id
    dto.confirmationNumber = entity.confirmationNumber
    dto.payerUserId = entity.payerUserId
    dto.payerKind = entity.payerKind
    dto.payerName = entity.payerName
    dto.payerCode = entity.payerCode
    dto.targetCashAccountId = entity.targetCashAccountId
    dto.targetCashAccountName = entity.targetCashAccountName
    dto.targetBankName = entity.targetBankName
    dto.targetAccountNumber = entity.targetAccountNumber
    dto.transferDate = entity.transferDate.toISOString()
    dto.amount = centsToNumber(entity.amountCents)
    dto.proofFileId = entity.proofFileId
    dto.proofFile = TransferConfirmationProofFileResponseDto.fromDomain(
      entity.proofFile,
    )
    dto.note = entity.note
    dto.status = entity.status
    dto.rejectionReason = entity.rejectionReason
    dto.reviewedBy = entity.reviewedBy
    dto.reviewedAt = entity.reviewedAt ? entity.reviewedAt.toISOString() : null
    dto.studentPaymentId = entity.studentPaymentId
    dto.studentPaymentReceiptNumber = entity.studentPaymentReceiptNumber
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    dto.items = entity.items.map((item) =>
      TransferConfirmationItemResponseDto.fromDomain(item),
    )
    return dto
  }
}

export class TransferConfirmationListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): TransferConfirmationListMetaDto {
    const dto = new TransferConfirmationListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class TransferConfirmationListResponseDto {
  @ApiProperty({ type: () => [TransferConfirmationResponseDto] })
  data!: TransferConfirmationResponseDto[]

  @ApiProperty({ type: () => TransferConfirmationListMetaDto })
  meta!: TransferConfirmationListMetaDto

  static fromDomain(
    result: PaginatedResponse<TransferConfirmationRecord>,
  ): TransferConfirmationListResponseDto {
    const dto = new TransferConfirmationListResponseDto()
    dto.data = result.data.map((row) =>
      TransferConfirmationResponseDto.fromDomain(row),
    )
    dto.meta = TransferConfirmationListMetaDto.fromDomain(result.meta)
    return dto
  }
}
