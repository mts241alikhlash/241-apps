import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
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
  ValidateNested,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  PAYMENT_STATUSES,
  type PaymentStatus,
} from '../../../../shared/domain/enums.js'
import {
  PAYMENT_SORT_KEYS,
  type PaymentSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/repositories/payment.repository.js'

export class ListPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PAYMENT_SORT_KEYS, default: 'paymentDate' })
  @IsOptional()
  @IsIn(PAYMENT_SORT_KEYS)
  sortBy?: PaymentSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  payerUserId?: string

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ enum: PAYMENT_STATUSES })
  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  status?: PaymentStatus
}

export class PaymentAllocationInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  billId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  billItemId!: string

  @ApiProperty({ example: 150000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number
}

export class CreatePaymentRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  payerUserId!: string

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  paymentDate!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ enum: PAYMENT_METHODS })
  @IsIn(PAYMENT_METHODS)
  paymentMethod!: PaymentMethod

  @ApiProperty({ type: () => [PaymentAllocationInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PaymentAllocationInputDto)
  allocations!: PaymentAllocationInputDto[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class VoidPaymentRequestDto {
  @ApiProperty({ example: 'Salah nominal pembayaran', maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  voidReason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  reversalDate?: string
}
