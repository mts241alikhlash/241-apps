import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import type { SchoolProfile } from '../../../../platform/school-profile/school-profile.port.js'
import {
  CASHIER_DEPOSIT_SOURCE_TYPES,
  type CashierDepositSourceType,
  CASHIER_DEPOSIT_STATUSES,
  type CashierDepositStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { CashierDepositDetail } from '../../../application/use-cases/get-cashier-deposit/get-cashier-deposit.use-case.js'
import type {
  CashierDepositItemRecord,
  CashierDepositRecord,
  UnremittedCashReceiptRecord,
} from '../../../domain/entities/cashier-deposit.entity.js'

export class UnremittedCashReceiptResponseDto {
  @ApiProperty({ enum: CASHIER_DEPOSIT_SOURCE_TYPES })
  sourceType!: CashierDepositSourceType
  @ApiProperty({ format: 'uuid' }) sourceId!: string
  @ApiProperty({ example: 'KWT-202612-0001' }) documentNumber!: string
  @ApiProperty({ format: 'date-time' }) transactionDate!: string
  @ApiProperty() description!: string
  @ApiProperty() counterpartyName!: string
  @ApiProperty() counterpartyCode!: string
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty() cashAccountName!: string
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty({ format: 'uuid' }) actorId!: string
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(
    entity: UnremittedCashReceiptRecord,
  ): UnremittedCashReceiptResponseDto {
    const dto = new UnremittedCashReceiptResponseDto()
    dto.sourceType = entity.sourceType
    dto.sourceId = entity.sourceId
    dto.documentNumber = entity.documentNumber
    dto.transactionDate = entity.transactionDate.toISOString()
    dto.description = entity.description
    dto.counterpartyName = entity.counterpartyName
    dto.counterpartyCode = entity.counterpartyCode
    dto.cashAccountId = entity.cashAccountId
    dto.cashAccountName = entity.cashAccountName
    dto.amount = centsToNumber(entity.amountCents)
    dto.actorId = entity.actorId
    dto.note = entity.note
    dto.createdAt = entity.createdAt.toISOString()
    return dto
  }
}

export class CashierDepositItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ enum: CASHIER_DEPOSIT_SOURCE_TYPES })
  sourceType!: CashierDepositSourceType
  @ApiProperty({ format: 'uuid' }) sourceId!: string
  @ApiProperty({ example: 'KWT-202612-0001' }) documentNumber!: string
  @ApiProperty({ format: 'date-time' }) transactionDate!: string
  @ApiProperty() description!: string
  @ApiProperty() counterpartyName!: string
  @ApiProperty() counterpartyCode!: string
  @ApiProperty({ example: 'POSTED' }) sourceStatus!: string
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty({ type: Boolean }) isActive!: boolean

  static fromDomain(
    item: CashierDepositItemRecord,
  ): CashierDepositItemResponseDto {
    const dto = new CashierDepositItemResponseDto()
    dto.id = item.id
    dto.sourceType = item.sourceType
    dto.sourceId = item.sourceId
    dto.documentNumber = item.documentNumber
    dto.transactionDate = item.transactionDate.toISOString()
    dto.description = item.description
    dto.counterpartyName = item.counterpartyName
    dto.counterpartyCode = item.counterpartyCode
    dto.sourceStatus = item.sourceStatus
    dto.amount = centsToNumber(item.amountCents)
    dto.isActive = item.isActive
    return dto
  }
}

export class CashierDepositResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'STR-202612-0001' }) depositNumber!: string
  @ApiProperty({ format: 'date-time' }) depositDate!: string
  @ApiProperty({ format: 'uuid' }) submittedBy!: string
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  receivedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  receivedAt!: string | null
  @ApiProperty({ example: 350000 }) totalAmount!: number
  @ApiProperty({ enum: CASHIER_DEPOSIT_STATUSES })
  status!: CashierDepositStatus
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ type: () => [CashierDepositItemResponseDto] })
  items!: CashierDepositItemResponseDto[]

  static fromDomain(entity: CashierDepositRecord): CashierDepositResponseDto {
    const dto = new CashierDepositResponseDto()
    dto.id = entity.id
    dto.depositNumber = entity.depositNumber
    dto.depositDate = entity.depositDate.toISOString()
    dto.submittedBy = entity.submittedBy
    dto.submittedAt = entity.submittedAt
      ? entity.submittedAt.toISOString()
      : null
    dto.receivedBy = entity.receivedBy
    dto.receivedAt = entity.receivedAt ? entity.receivedAt.toISOString() : null
    dto.totalAmount = centsToNumber(entity.totalAmountCents)
    dto.status = entity.status
    dto.note = entity.note
    dto.rejectionReason = entity.rejectionReason
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    dto.items = entity.items.map((item) =>
      CashierDepositItemResponseDto.fromDomain(item),
    )
    return dto
  }
}

export class CashierDepositSchoolLetterheadDto {
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) email!: string | null
  @ApiProperty({ type: String, nullable: true }) phone!: string | null
  @ApiProperty({ type: String, nullable: true }) nsm!: string | null
  @ApiProperty({ type: String, nullable: true }) npsn!: string | null
  @ApiProperty({ type: String, nullable: true }) address!: string | null

  static fromDomain(profile: SchoolProfile): CashierDepositSchoolLetterheadDto {
    const dto = new CashierDepositSchoolLetterheadDto()
    dto.name = profile.name
    dto.email = profile.email
    dto.phone = profile.phone
    dto.nsm = profile.nsm
    dto.npsn = profile.npsn
    dto.address = profile.address
    return dto
  }
}

export class CashierDepositDetailResponseDto {
  @ApiProperty({ type: () => CashierDepositSchoolLetterheadDto })
  school!: CashierDepositSchoolLetterheadDto

  @ApiProperty({ type: () => CashierDepositResponseDto })
  deposit!: CashierDepositResponseDto

  static fromDomain(
    detail: CashierDepositDetail,
  ): CashierDepositDetailResponseDto {
    const dto = new CashierDepositDetailResponseDto()
    dto.school = CashierDepositSchoolLetterheadDto.fromDomain(detail.school)
    dto.deposit = CashierDepositResponseDto.fromDomain(detail.deposit)
    return dto
  }
}

export class CashierDepositListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): CashierDepositListMetaDto {
    const dto = new CashierDepositListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class CashierDepositListResponseDto {
  @ApiProperty({ type: () => [CashierDepositResponseDto] })
  data!: CashierDepositResponseDto[]

  @ApiProperty({ type: () => CashierDepositListMetaDto })
  meta!: CashierDepositListMetaDto

  static fromDomain(
    result: PaginatedResponse<CashierDepositRecord>,
  ): CashierDepositListResponseDto {
    const dto = new CashierDepositListResponseDto()
    dto.data = result.data.map((row) =>
      CashierDepositResponseDto.fromDomain(row),
    )
    dto.meta = CashierDepositListMetaDto.fromDomain(result.meta)
    return dto
  }
}
