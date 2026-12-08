import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  CASHIER_DEPOSIT_SOURCE_TYPES,
  type CashierDepositSourceType,
  CASHIER_DEPOSIT_STATUSES,
  type CashierDepositStatus,
} from '../../../../shared/domain/enums.js'

export class CashierDepositSourceItemInputDto {
  @ApiProperty({ enum: CASHIER_DEPOSIT_SOURCE_TYPES })
  @IsIn(CASHIER_DEPOSIT_SOURCE_TYPES)
  sourceType!: CashierDepositSourceType

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  sourceId!: string
}

export class ListUnremittedPaymentsQueryDto {
  @ApiPropertyOptional({ enum: CASHIER_DEPOSIT_SOURCE_TYPES })
  @IsOptional()
  @IsIn(CASHIER_DEPOSIT_SOURCE_TYPES)
  sourceType?: CashierDepositSourceType

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  receivedBy?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class ListCashierDepositsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CASHIER_DEPOSIT_STATUSES })
  @IsOptional()
  @IsIn(CASHIER_DEPOSIT_STATUSES)
  status?: CashierDepositStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  submittedBy?: string

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class CreateCashierDepositRequestDto {
  @ApiProperty({ example: '2026-12-07' })
  @IsDateString()
  depositDate!: string

  @ApiProperty({ type: () => [CashierDepositSourceItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CashierDepositSourceItemInputDto)
  items!: CashierDepositSourceItemInputDto[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class UpdateCashierDepositRequestDto {
  @ApiProperty({ example: '2026-12-07' })
  @IsDateString()
  depositDate!: string

  @ApiProperty({ type: () => [CashierDepositSourceItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CashierDepositSourceItemInputDto)
  items!: CashierDepositSourceItemInputDto[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class RejectCashierDepositRequestDto {
  @ApiProperty({ example: 'Jumlah uang fisik tidak sesuai', maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason!: string
}
