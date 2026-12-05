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
import {
  BUDGET_PLAN_STATUSES,
  type BudgetPlanStatus,
} from '../../../../shared/domain/enums.js'

export class ListBudgetPlansQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  academicYearId?: string

  @ApiPropertyOptional({ enum: BUDGET_PLAN_STATUSES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(BUDGET_PLAN_STATUSES)
  status?: BudgetPlanStatus
}

export class BudgetLineInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fundId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiProperty({ example: 1500000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  plannedAmount!: number

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null
}

export class CreateBudgetPlanRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  academicYearId!: string

  @ApiProperty({ example: 'RAPBM Tahun Ajaran 2026/2027', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ example: '2026-07-01' })
  @IsDateString()
  startDate!: string

  @ApiProperty({ example: '2027-06-30' })
  @IsDateString()
  endDate!: string

  @ApiProperty({ type: () => [BudgetLineInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BudgetLineInputDto)
  lines!: BudgetLineInputDto[]
}

export class UpdateBudgetPlanRequestDto {
  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ example: '2026-07-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  startDate?: string

  @ApiPropertyOptional({ example: '2027-06-30' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  endDate?: string

  @ApiPropertyOptional({ type: () => [BudgetLineInputDto] })
  @ValidateIf((_o, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BudgetLineInputDto)
  lines?: BudgetLineInputDto[]
}
