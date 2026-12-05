import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator'
import {
  AdmissionPaymentStatus,
  toNumericValue,
} from '@mts241alikhlash/nest-core/domain'
import { AdmissionStatus } from '../../../shared/domain/enums/admission-status.enum.js'
import type { AdmissionApplicationListRow } from '../../application/domain/entities/admission-application.entity.js'
import type { InternalPaymentRow } from '../../payment/index.js'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const optionalLimit = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>
  key: string
}) => {
  const raw = obj[key]
  if (raw === undefined || raw === null) return undefined
  if (typeof raw === 'string') {
    return raw.trim() === '' ? undefined : Number(raw)
  }
  return typeof raw === 'number' ? raw : Number.NaN
}

const parseStatuses = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>
  key: string
}): AdmissionPaymentStatus[] | undefined => {
  const raw = obj[key]
  if (raw === undefined || raw === null) return undefined
  const items: unknown[] = Array.isArray(raw) ? (raw as unknown[]) : [raw]
  const parsed = items
    .flatMap<unknown>((item) =>
      typeof item === 'string' ? item.split(',') : [item],
    )
    .map<unknown>((item) => (typeof item === 'string' ? item.trim() : item))
    .filter((item) => item !== '')
  if (parsed.length === 0) return undefined
  return [...new Set(parsed)] as AdmissionPaymentStatus[]
}

export class AdmissionInternalApplicationsQueryDto {
  @ApiPropertyOptional({
    description: 'Search by name, registration number, or email',
  })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  search?: string

  @ApiPropertyOptional({ enum: AdmissionStatus })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(AdmissionStatus)
  status?: AdmissionStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  waveId?: string

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 1000 })
  @IsOptional()
  @Transform(optionalLimit)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}

export class AdmissionInternalByUsersDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID('4', { each: true })
  userIds!: string[]
}

export class AdmissionInternalApplicationDto {
  @ApiProperty() id!: string
  @ApiProperty() userId!: string
  @ApiProperty() registrationNumber!: string
  @ApiProperty() fullName!: string
  @ApiProperty({ enum: AdmissionStatus }) status!: `${AdmissionStatus}`
  @ApiProperty() waveId!: string
  @ApiProperty({ type: String, nullable: true }) waveName!: string | null
  @ApiProperty({ type: String, nullable: true }) targetGradeId!: string | null

  static fromDomain(
    row: AdmissionApplicationListRow,
  ): AdmissionInternalApplicationDto {
    const dto = new AdmissionInternalApplicationDto()
    dto.id = row.id
    dto.userId = row.userId ?? ''
    dto.registrationNumber = row.registrationNumber
    dto.fullName = row.fullName
    dto.status = row.status
    dto.waveId = row.waveId
    dto.waveName = row.wave?.name ?? null
    dto.targetGradeId = row.targetGradeId ?? null
    return dto
  }
}

export class AdmissionInternalApplicationListResponseDto {
  @ApiProperty({ type: [AdmissionInternalApplicationDto] })
  data!: AdmissionInternalApplicationDto[]

  static fromDomain(
    rows: AdmissionApplicationListRow[],
  ): AdmissionInternalApplicationListResponseDto {
    const dto = new AdmissionInternalApplicationListResponseDto()
    dto.data = rows.map((row) =>
      AdmissionInternalApplicationDto.fromDomain(row),
    )
    return dto
  }
}

export class AdmissionInternalPaymentsQueryDto {
  @ApiPropertyOptional({
    enum: AdmissionPaymentStatus,
    isArray: true,
    description: 'Filter by payment statuses (comma-separated or repeated)',
  })
  @IsOptional()
  @Transform(parseStatuses)
  @IsArray()
  @IsEnum(AdmissionPaymentStatus, { each: true })
  statuses?: AdmissionPaymentStatus[]

  @ApiPropertyOptional({ default: 200, minimum: 1, maximum: 1000 })
  @IsOptional()
  @Transform(optionalLimit)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}

export class AdmissionInternalBankAccountDto {
  @ApiProperty() id!: string
  @ApiProperty() bankName!: string
  @ApiProperty() accountNumber!: string
  @ApiProperty() accountHolder!: string
}

export class AdmissionInternalPaymentDto {
  @ApiProperty() paymentId!: string
  @ApiProperty() applicationId!: string
  @ApiProperty() registrationNumber!: string
  @ApiProperty() applicantName!: string
  @ApiProperty() waveName!: string
  @ApiProperty({ type: Number }) amount!: number
  @ApiProperty({ enum: AdmissionPaymentStatus })
  status!: `${AdmissionPaymentStatus}`
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  transferDate!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  verifiedAt!: string | null
  @ApiProperty({
    type: () => AdmissionInternalBankAccountDto,
    nullable: true,
  })
  bankAccount!: AdmissionInternalBankAccountDto | null

  static fromDomain(row: InternalPaymentRow): AdmissionInternalPaymentDto {
    const dto = new AdmissionInternalPaymentDto()
    dto.paymentId = row.paymentId
    dto.applicationId = row.applicationId
    dto.registrationNumber = row.registrationNumber
    dto.applicantName = row.applicantName
    dto.waveName = row.waveName
    dto.amount = toNumericValue(row.amount)
    dto.status = row.status
    dto.transferDate = row.transferDate?.toISOString() ?? null
    dto.verifiedAt = row.verifiedAt?.toISOString() ?? null
    dto.bankAccount = row.bankAccount
      ? {
          id: row.bankAccount.id,
          bankName: row.bankAccount.bankName,
          accountNumber: row.bankAccount.accountNumber,
          accountHolder: row.bankAccount.accountHolder,
        }
      : null
    return dto
  }
}

export class AdmissionInternalPaymentListResponseDto {
  @ApiProperty({ type: [AdmissionInternalPaymentDto] })
  data!: AdmissionInternalPaymentDto[]

  static fromDomain(
    rows: InternalPaymentRow[],
  ): AdmissionInternalPaymentListResponseDto {
    const dto = new AdmissionInternalPaymentListResponseDto()
    dto.data = rows.map((row) => AdmissionInternalPaymentDto.fromDomain(row))
    return dto
  }
}
