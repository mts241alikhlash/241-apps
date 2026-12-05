import { ApiProperty } from '@nestjs/swagger'
import {
  SAVINGS_TX_STATUSES,
  type SavingsTxStatus,
  SAVINGS_TX_TYPES,
  type SavingsTxType,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  EnrichedStudentSavingsAccount,
  ListSavingsAccountsResult,
} from '../../../application/use-cases/list-savings-accounts/list-savings-accounts.use-case.js'
import type {
  ListStudentSavingsTransactionsResult,
  StudentSavingsTransactionsMeta,
} from '../../../application/use-cases/list-student-savings-transactions/list-student-savings-transactions.use-case.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import type { SavingsAccountsListMeta } from '../../../domain/repositories/savings.repository.js'

export class StudentSavingsAccountResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ example: 100000 }) currentBalance!: number
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: EnrichedStudentSavingsAccount,
  ): StudentSavingsAccountResponseDto {
    const dto = new StudentSavingsAccountResponseDto()
    dto.id = entity.id
    dto.userId = entity.userId
    dto.studentId = entity.studentId
    dto.studentNis = entity.studentNis
    dto.studentName = entity.studentName
    dto.currentBalance = centsToNumber(entity.currentBalanceCents)
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class StudentSavingsAccountListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number
  @ApiProperty({ type: Number, example: 330000 })
  totalSavingsLiability!: number

  static fromDomain(
    meta: SavingsAccountsListMeta,
  ): StudentSavingsAccountListMetaDto {
    const dto = new StudentSavingsAccountListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    dto.totalSavingsLiability = centsToNumber(meta.totalSavingsLiabilityCents)
    return dto
  }
}

export class StudentSavingsAccountListResponseDto {
  @ApiProperty({ type: () => [StudentSavingsAccountResponseDto] })
  data!: StudentSavingsAccountResponseDto[]

  @ApiProperty({ type: () => StudentSavingsAccountListMetaDto })
  meta!: StudentSavingsAccountListMetaDto

  static fromDomain(
    result: ListSavingsAccountsResult,
  ): StudentSavingsAccountListResponseDto {
    const dto = new StudentSavingsAccountListResponseDto()
    dto.data = result.data.map((row) =>
      StudentSavingsAccountResponseDto.fromDomain(row),
    )
    dto.meta = StudentSavingsAccountListMetaDto.fromDomain(result.meta)
    return dto
  }
}

export class StudentSavingsTransactionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'TAB-202612-0001' }) slipNumber!: string
  @ApiProperty({ format: 'uuid' }) savingsAccountId!: string
  @ApiProperty({ format: 'date-time' }) transactionDate!: string
  @ApiProperty({ enum: SAVINGS_TX_TYPES }) type!: SavingsTxType
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty({ example: 100000 }) amount!: number
  @ApiProperty({ example: 100000 }) balanceAfter!: number
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ enum: SAVINGS_TX_STATUSES }) status!: SavingsTxStatus
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ format: 'uuid' }) processedBy!: string
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: StudentSavingsTransactionRecord,
  ): StudentSavingsTransactionResponseDto {
    const dto = new StudentSavingsTransactionResponseDto()
    dto.id = entity.id
    dto.slipNumber = entity.slipNumber
    dto.savingsAccountId = entity.savingsAccountId
    dto.transactionDate = entity.transactionDate.toISOString()
    dto.type = entity.type
    dto.cashAccountId = entity.cashAccountId
    dto.amount = centsToNumber(entity.amountCents)
    dto.balanceAfter = centsToNumber(entity.balanceAfterCents)
    dto.note = entity.note
    dto.status = entity.status
    dto.voidReason = entity.voidReason
    dto.processedBy = entity.processedBy
    dto.journalEntryId = entity.journalEntryId
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class StudentSavingsTransactionsMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  accountId!: string | null
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: Number }) currentBalance!: number
  @ApiProperty() isActive!: boolean

  static fromDomain(
    meta: StudentSavingsTransactionsMeta,
  ): StudentSavingsTransactionsMetaDto {
    const dto = new StudentSavingsTransactionsMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    dto.accountId = meta.accountId
    dto.userId = meta.userId
    dto.studentId = meta.studentId
    dto.studentNis = meta.studentNis
    dto.studentName = meta.studentName
    dto.currentBalance = centsToNumber(meta.currentBalanceCents)
    dto.isActive = meta.isActive
    return dto
  }
}

export class StudentSavingsTransactionListResponseDto {
  @ApiProperty({ type: () => [StudentSavingsTransactionResponseDto] })
  data!: StudentSavingsTransactionResponseDto[]

  @ApiProperty({ type: () => StudentSavingsTransactionsMetaDto })
  meta!: StudentSavingsTransactionsMetaDto

  static fromDomain(
    result: ListStudentSavingsTransactionsResult,
  ): StudentSavingsTransactionListResponseDto {
    const dto = new StudentSavingsTransactionListResponseDto()
    dto.data = result.data.map((row) =>
      StudentSavingsTransactionResponseDto.fromDomain(row),
    )
    dto.meta = StudentSavingsTransactionsMetaDto.fromDomain(result.meta)
    return dto
  }
}
