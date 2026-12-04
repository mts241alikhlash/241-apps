import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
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
  ValidateIf,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import { toBoolean } from '@mts241alikhlash/nest-core/validators'
import {
  SAVINGS_TX_STATUSES,
  type SavingsTxStatus,
  SAVINGS_TX_TYPES,
  type SavingsTxType,
} from '../../../../shared/domain/enums.js'
import {
  SAVINGS_ACCOUNT_SORT_KEYS,
  type SavingsAccountSortKey,
  SAVINGS_TX_SORT_KEYS,
  type SavingsTxSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/repositories/savings.repository.js'

export class ListSavingsAccountsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: SAVINGS_ACCOUNT_SORT_KEYS,
    default: 'updatedAt',
  })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_ACCOUNT_SORT_KEYS)
  sortBy?: SavingsAccountSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  search?: string

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
    obj[key] === null ? null : toBoolean(obj[key]),
  )
  @IsBoolean()
  isActive?: boolean
}

export class ListSavingsTransactionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: SAVINGS_TX_SORT_KEYS,
    default: 'transactionDate',
  })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_SORT_KEYS)
  sortBy?: SavingsTxSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ enum: SAVINGS_TX_TYPES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_TYPES)
  type?: SavingsTxType

  @ApiPropertyOptional({ enum: SAVINGS_TX_STATUSES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_STATUSES)
  status?: SavingsTxStatus

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  toDate?: string
}

export class DepositSavingsRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  userId!: string

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transactionDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ example: 100000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isOpeningBalance?: boolean

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class WithdrawSavingsRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  userId!: string

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transactionDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ example: 50000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class VoidSavingsTransactionRequestDto {
  @ApiProperty({ example: 'Salah nominal transaksi tabungan', maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  voidReason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  reversalDate?: string
}
