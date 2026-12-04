import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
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
  TRANSFER_STATUSES,
  type TransferStatus,
} from '../../../../shared/domain/enums.js'
import {
  SORT_ORDERS,
  type SortOrder,
  TRANSFER_SORT_KEYS,
  type TransferSortKey,
} from '../../../domain/repositories/transfer-query.types.js'

export class ListTransfersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRANSFER_SORT_KEYS, default: 'transferDate' })
  @IsOptional()
  @IsIn(TRANSFER_SORT_KEYS)
  sortBy?: TransferSortKey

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

  @ApiPropertyOptional({ enum: TRANSFER_STATUSES })
  @IsOptional()
  @IsIn(TRANSFER_STATUSES)
  status?: TransferStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class CreateCashTransferRequestDto {
  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transferDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fromCashAccountId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  toCashAccountId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fundId!: string

  @ApiProperty({ example: 500000, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiProperty({ example: 'Setoran tunai ke Bank BSI', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string
}

export class CreateFundTransferRequestDto {
  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transferDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fromFundId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  toFundId!: string

  @ApiProperty({ example: 300000, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiProperty({ example: 'Subsidi kegiatan ujian dari SPP', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string
}

export class VoidTransferRequestDto {
  @ApiProperty({
    example: 'Koreksi salah nominal transfer',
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
