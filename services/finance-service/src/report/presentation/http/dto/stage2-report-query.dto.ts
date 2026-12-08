import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator'
import { toBoolean } from '@mts241alikhlash/nest-core/validators'
import {
  STUDENT_STATUS_FILTERS,
  type StudentStatusFilter,
} from '../../../../platform/student-lookup/student-lookup.port.js'
import { PAYER_KINDS, type PayerKind } from '../../../../shared/domain/enums.js'

export class ArrearsReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  asOfDate?: string

  @ApiPropertyOptional({ enum: PAYER_KINDS })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(PAYER_KINDS)
  payerKind?: PayerKind

  @ApiPropertyOptional({ enum: STUDENT_STATUS_FILTERS })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(STUDENT_STATUS_FILTERS)
  studentStatus?: StudentStatusFilter

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  academicYearId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  semesterId?: string

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
    obj[key] === null ? null : toBoolean(obj[key]),
  )
  @IsBoolean()
  overdueOnly?: boolean

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  search?: string
}

export class StudentBillsReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  asOfDate?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  academicYearId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  fundId?: string
}

export class SavingsRecapReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  asOfDate?: string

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

export class SavingsCardReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  asOfDate?: string

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  toDate?: string
}
