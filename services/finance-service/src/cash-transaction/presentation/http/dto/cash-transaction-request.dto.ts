import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  CASH_TRANSACTION_STATUSES,
  type CashTransactionStatus,
  CATEGORY_DIRECTIONS,
  type CategoryDirection,
} from '../../../../shared/domain/enums.js'
import {
  CASH_TRANSACTION_SORT_KEYS,
  type CashTransactionSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/repositories/cash-transaction.repository.js'

export class ListCashTransactionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: CASH_TRANSACTION_SORT_KEYS,
    default: 'transactionDate',
  })
  @IsOptional()
  @IsIn(CASH_TRANSACTION_SORT_KEYS)
  sortBy?: CashTransactionSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ enum: CATEGORY_DIRECTIONS })
  @IsOptional()
  @IsIn(CATEGORY_DIRECTIONS)
  direction?: CategoryDirection

  @ApiPropertyOptional({ enum: CASH_TRANSACTION_STATUSES })
  @IsOptional()
  @IsIn(CASH_TRANSACTION_STATUSES)
  status?: CashTransactionStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class CreateCashTransactionRequestDto {
  @ApiProperty({ enum: CATEGORY_DIRECTIONS })
  @IsIn(CATEGORY_DIRECTIONS)
  direction!: CategoryDirection

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transactionDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fundId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiProperty({ example: 150000, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiProperty({ example: 'Pembelian ATK ujian', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  counterparty?: string | null

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  submitImmediately?: boolean

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  approveImmediately?: boolean

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  confirmOverBudget?: boolean
}

export class UpdateCashTransactionRequestDto {
  @ApiPropertyOptional({ example: '2026-12-04' })
  @IsOptional()
  @IsDateString()
  transactionDate?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ example: 150000, minimum: 0.01 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount?: number

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description?: string

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  counterparty?: string | null
}

export class ApproveCashTransactionRequestDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  confirmOverBudget?: boolean
}

export class RejectCashTransactionRequestDto {
  @ApiProperty({
    example: 'Nota tidak lengkap',
    minLength: 1,
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason!: string
}

export class VoidCashTransactionRequestDto {
  @ApiProperty({
    example: 'Salah input nominal',
    minLength: 1,
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  voidReason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @IsOptional()
  @IsDateString()
  reversalDate?: string
}
