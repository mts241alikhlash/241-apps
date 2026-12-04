import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import {
  CASH_TRANSACTION_STATUSES,
  type CashTransactionStatus,
  CATEGORY_DIRECTIONS,
  type CategoryDirection,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  CashTransactionRecord,
  FinanceProofFileRecord,
} from '../../../domain/entities/cash-transaction.entity.js'

export class FinanceProofFileResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() originalName!: string
  @ApiProperty() mimeType!: string
  @ApiProperty({ type: Number }) sizeBytes!: number
  @ApiProperty() storageKey!: string
  @ApiProperty({ format: 'uuid' }) uploadedBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(file: FinanceProofFileRecord): FinanceProofFileResponseDto {
    const dto = new FinanceProofFileResponseDto()
    dto.id = file.id
    dto.originalName = file.originalName
    dto.mimeType = file.mimeType
    dto.sizeBytes = file.sizeBytes
    dto.storageKey = file.storageKey
    dto.uploadedBy = file.uploadedBy
    dto.createdAt = file.createdAt.toISOString()
    return dto
  }
}

export class CashTransactionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KM-202612-0001' }) documentNumber!: string
  @ApiProperty({ enum: CATEGORY_DIRECTIONS }) direction!: CategoryDirection
  @ApiProperty({ format: 'date-time' }) transactionDate!: string
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty() description!: string
  @ApiProperty({ type: String, nullable: true }) counterparty!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  proofFileId!: string | null
  @ApiProperty({ type: () => FinanceProofFileResponseDto, nullable: true })
  proofFile!: FinanceProofFileResponseDto | null
  @ApiProperty({ enum: CASH_TRANSACTION_STATUSES })
  status!: CashTransactionStatus
  @ApiProperty() budgetWarningConfirmed!: boolean
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  approvedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  approvedAt!: string | null
  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  journalEntryId!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: CashTransactionRecord): CashTransactionResponseDto {
    const dto = new CashTransactionResponseDto()
    dto.id = entity.id
    dto.documentNumber = entity.documentNumber
    dto.direction = entity.direction
    dto.transactionDate = entity.transactionDate.toISOString()
    dto.cashAccountId = entity.cashAccountId
    dto.fundId = entity.fundId
    dto.categoryId = entity.categoryId
    dto.amount = centsToNumber(entity.amountCents)
    dto.description = entity.description
    dto.counterparty = entity.counterparty
    dto.proofFileId = entity.proofFileId
    dto.proofFile = entity.proofFile
      ? FinanceProofFileResponseDto.fromDomain(entity.proofFile)
      : null
    dto.status = entity.status
    dto.budgetWarningConfirmed = entity.budgetWarningConfirmed
    dto.createdBy = entity.createdBy
    dto.submittedAt = entity.submittedAt
      ? entity.submittedAt.toISOString()
      : null
    dto.approvedBy = entity.approvedBy
    dto.approvedAt = entity.approvedAt ? entity.approvedAt.toISOString() : null
    dto.rejectionReason = entity.rejectionReason
    dto.voidReason = entity.voidReason
    dto.journalEntryId = entity.journalEntryId
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class CashTransactionListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): CashTransactionListMetaDto {
    const dto = new CashTransactionListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class CashTransactionListResponseDto {
  @ApiProperty({ type: () => [CashTransactionResponseDto] })
  data!: CashTransactionResponseDto[]

  @ApiProperty({ type: () => CashTransactionListMetaDto })
  meta!: CashTransactionListMetaDto

  static fromDomain(
    result: PaginatedResponse<CashTransactionRecord>,
  ): CashTransactionListResponseDto {
    const dto = new CashTransactionListResponseDto()
    dto.data = result.data.map((row) =>
      CashTransactionResponseDto.fromDomain(row),
    )
    dto.meta = CashTransactionListMetaDto.fromDomain(result.meta)
    return dto
  }
}
