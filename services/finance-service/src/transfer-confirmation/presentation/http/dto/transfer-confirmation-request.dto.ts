import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { plainToInstance, Transform, Type } from 'class-transformer'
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
  ValidateNested,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  TRANSFER_CONFIRMATION_STATUSES,
  type TransferConfirmationStatus,
} from '../../../../shared/domain/enums.js'

export class TransferConfirmationItemInputDto {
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

export class ListMeTransferConfirmationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRANSFER_CONFIRMATION_STATUSES })
  @IsOptional()
  @IsIn(TRANSFER_CONFIRMATION_STATUSES)
  status?: TransferConfirmationStatus
}

export class ListTransferConfirmationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRANSFER_CONFIRMATION_STATUSES })
  @IsOptional()
  @IsIn(TRANSFER_CONFIRMATION_STATUSES)
  status?: TransferConfirmationStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  targetCashAccountId?: string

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

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class CreateMeTransferConfirmationRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  targetCashAccountId!: string

  @ApiProperty({ example: '2026-12-07' })
  @IsDateString()
  transferDate!: string

  @ApiProperty({
    type: String,
    description: 'JSON array of { billId, billItemId, amount }',
  })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      try {
        const parsed: unknown = JSON.parse(value)
        return Array.isArray(parsed)
          ? plainToInstance(TransferConfirmationItemInputDto, parsed)
          : parsed
      } catch {
        return value
      }
    }
    if (Array.isArray(value)) {
      return plainToInstance(TransferConfirmationItemInputDto, value)
    }
    return value
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  items!: TransferConfirmationItemInputDto[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class ApproveTransferConfirmationRequestDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ example: '2026-12-07' })
  @IsOptional()
  @IsDateString()
  paymentDate?: string

  @ApiPropertyOptional({ type: () => [TransferConfirmationItemInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TransferConfirmationItemInputDto)
  allocations?: TransferConfirmationItemInputDto[]

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class RejectTransferConfirmationRequestDto {
  @ApiProperty({
    example: 'Mutasi tidak ditemukan di rekening bank',
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason!: string
}
