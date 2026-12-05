import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'

export class ListAdmissionPaymentsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 1000, default: 200 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}

export class PostAdmissionPaymentsRequestDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  paymentIds!: string[]

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transactionDate!: string
}

export class ListPayrollRunsQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number
}

export class PostPayrollRunAllocationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fundId!: string

  @ApiProperty({ example: 300000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number
}

export class PostPayrollRunRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  payrollRunId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cashAccountId!: string

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  transactionDate!: string

  @ApiProperty({ type: () => [PostPayrollRunAllocationDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PostPayrollRunAllocationDto)
  allocations!: PostPayrollRunAllocationDto[]

  @ApiPropertyOptional({ example: '5101', maxLength: 20 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  recoveryAccountCode?: string
}
