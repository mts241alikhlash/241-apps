import { ApiPropertyOptional } from '@nestjs/swagger'
import { PayrollRunStatus } from '../../../../generated/prisma/client.js'
import { Transform } from 'class-transformer'
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator'

const emptyToUndefined = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>
  key: string
}) => {
  const raw = obj[key]
  if (raw === undefined || raw === null) return undefined
  if (typeof raw === 'string' && raw.trim() === '') return undefined
  return raw
}

const optionalYear = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>
  key: string
}) => {
  const raw = emptyToUndefined({ obj, key })
  if (raw === undefined) return undefined
  return typeof raw === 'string' || typeof raw === 'number'
    ? Number(raw)
    : Number.NaN
}

export class PayrollRunQueryDto {
  @ApiPropertyOptional({ type: Number, example: 2026 })
  @IsOptional()
  @Transform(optionalYear)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiPropertyOptional({ enum: PayrollRunStatus })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(PayrollRunStatus)
  status?: PayrollRunStatus
}
