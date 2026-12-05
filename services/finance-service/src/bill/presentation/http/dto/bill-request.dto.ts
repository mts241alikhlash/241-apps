import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  BILL_ADJUSTMENT_KINDS,
  type BillAdjustmentKind,
  BILL_STATUSES,
  type BillStatus,
  PAYER_KINDS,
  type PayerKind,
} from '../../../../shared/domain/enums.js'
import {
  BILL_SORT_KEYS,
  type BillSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/repositories/bill.repository.js'

export class ListBillsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BILL_SORT_KEYS, default: 'issueDate' })
  @IsOptional()
  @IsIn(BILL_SORT_KEYS)
  sortBy?: BillSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  payerUserId?: string

  @ApiPropertyOptional({ enum: PAYER_KINDS })
  @IsOptional()
  @IsIn(PAYER_KINDS)
  payerKind?: PayerKind

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  academicYearId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  semesterId?: string

  @ApiPropertyOptional({ enum: BILL_STATUSES })
  @IsOptional()
  @IsIn(BILL_STATUSES)
  status?: BillStatus

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  overdueOnly?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isOpeningBalance?: boolean

  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  periodYear?: number

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth?: number

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class IssueBillRequestDto {
  @ApiProperty({ enum: PAYER_KINDS })
  @IsIn(PAYER_KINDS)
  payerKind!: PayerKind

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  payerUserId!: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  feeTypeId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  feePackageId?: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  academicYearId!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  semesterId?: string | null

  @ApiPropertyOptional({ type: Number, example: 2026, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  periodYear?: number | null

  @ApiPropertyOptional({ type: Number, example: 12, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth?: number | null

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  issueDate!: string

  @ApiPropertyOptional({ type: String, example: '2026-12-10', nullable: true })
  @IsOptional()
  @IsDateString()
  dueDate?: string | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isOpeningBalance?: boolean

  @ApiPropertyOptional({ example: 150000, minimum: 0.01 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount?: number

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class BulkSppRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  feeTypeId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  academicYearId!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  semesterId?: string | null

  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  periodYear!: number

  @ApiProperty({ example: 12 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth!: number

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  issueDate?: string

  @ApiPropertyOptional({ type: String, example: '2026-12-10', nullable: true })
  @IsOptional()
  @IsDateString()
  dueDate?: string | null

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  gradeId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  classroomId?: string

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_o, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  userIds?: string[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class AdjustBillRequestDto {
  @ApiProperty({ enum: BILL_ADJUSTMENT_KINDS })
  @IsIn(BILL_ADJUSTMENT_KINDS)
  kind!: BillAdjustmentKind

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  itemId!: string

  @ApiProperty({ example: 50000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiProperty({ example: 'Keringanan biaya santri', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  adjustmentDate?: string
}

export class VoidBillRequestDto {
  @ApiProperty({ example: 'Salah nominal tagihan', maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  voidReason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  reversalDate?: string
}
