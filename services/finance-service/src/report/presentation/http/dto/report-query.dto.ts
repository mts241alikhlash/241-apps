import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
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
import {
  EXPORT_FORMATS,
  type ExportFormat,
} from '../../../domain/entities/report.entity.js'

export class ActivityReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string
}

export class CashbookReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cashAccountId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class FundCashbookReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class GeneralLedgerReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  accountId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class TrialBalanceReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  asOfDate?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class BalanceSheetReportQueryDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  asOfDate?: string
}

export class CashFlowReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string
}

export class ExportReportQueryDto extends ActivityReportQueryDto {
  @ApiPropertyOptional({ enum: EXPORT_FORMATS, default: 'xlsx' })
  @IsOptional()
  @IsIn(EXPORT_FORMATS)
  format?: ExportFormat

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  asOfDate?: string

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
  accountId?: string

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

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
    obj[key] === null ? null : toBoolean(obj[key]),
  )
  @IsBoolean()
  isActive?: boolean
}
