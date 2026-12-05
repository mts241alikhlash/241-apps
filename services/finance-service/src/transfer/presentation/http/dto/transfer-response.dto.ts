import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import {
  TRANSFER_STATUSES,
  type TransferStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'

export class TransferListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): TransferListMetaDto {
    const dto = new TransferListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class CashTransferResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KT-202612-0001' }) documentNumber!: string
  @ApiProperty({ format: 'date-time' }) transferDate!: string
  @ApiProperty({ format: 'uuid' }) fromCashAccountId!: string
  @ApiProperty({ format: 'uuid' }) toCashAccountId!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ example: 500000 }) amount!: number
  @ApiProperty() description!: string
  @ApiProperty({ enum: TRANSFER_STATUSES }) status!: TransferStatus
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  journalEntryId!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: CashTransferRecord): CashTransferResponseDto {
    const dto = new CashTransferResponseDto()
    dto.id = entity.id
    dto.documentNumber = entity.documentNumber
    dto.transferDate = entity.transferDate.toISOString()
    dto.fromCashAccountId = entity.fromCashAccountId
    dto.toCashAccountId = entity.toCashAccountId
    dto.fundId = entity.fundId
    dto.amount = centsToNumber(entity.amountCents)
    dto.description = entity.description
    dto.status = entity.status
    dto.createdBy = entity.createdBy
    dto.voidReason = entity.voidReason
    dto.journalEntryId = entity.journalEntryId
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class CashTransferListResponseDto {
  @ApiProperty({ type: () => [CashTransferResponseDto] })
  data!: CashTransferResponseDto[]

  @ApiProperty({ type: () => TransferListMetaDto })
  meta!: TransferListMetaDto

  static fromDomain(
    result: PaginatedResponse<CashTransferRecord>,
  ): CashTransferListResponseDto {
    const dto = new CashTransferListResponseDto()
    dto.data = result.data.map((row) => CashTransferResponseDto.fromDomain(row))
    dto.meta = TransferListMetaDto.fromDomain(result.meta)
    return dto
  }
}

export class FundTransferResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KT-202612-0002' }) documentNumber!: string
  @ApiProperty({ format: 'date-time' }) transferDate!: string
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty({ format: 'uuid' }) fromFundId!: string
  @ApiProperty({ format: 'uuid' }) toFundId!: string
  @ApiProperty({ example: 300000 }) amount!: number
  @ApiProperty() description!: string
  @ApiProperty({ enum: TRANSFER_STATUSES }) status!: TransferStatus
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  journalEntryId!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: FundTransferRecord): FundTransferResponseDto {
    const dto = new FundTransferResponseDto()
    dto.id = entity.id
    dto.documentNumber = entity.documentNumber
    dto.transferDate = entity.transferDate.toISOString()
    dto.cashAccountId = entity.cashAccountId
    dto.fromFundId = entity.fromFundId
    dto.toFundId = entity.toFundId
    dto.amount = centsToNumber(entity.amountCents)
    dto.description = entity.description
    dto.status = entity.status
    dto.createdBy = entity.createdBy
    dto.voidReason = entity.voidReason
    dto.journalEntryId = entity.journalEntryId
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class FundTransferListResponseDto {
  @ApiProperty({ type: () => [FundTransferResponseDto] })
  data!: FundTransferResponseDto[]

  @ApiProperty({ type: () => TransferListMetaDto })
  meta!: TransferListMetaDto

  static fromDomain(
    result: PaginatedResponse<FundTransferRecord>,
  ): FundTransferListResponseDto {
    const dto = new FundTransferListResponseDto()
    dto.data = result.data.map((row) => FundTransferResponseDto.fromDomain(row))
    dto.meta = TransferListMetaDto.fromDomain(result.meta)
    return dto
  }
}
