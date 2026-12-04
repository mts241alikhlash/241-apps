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
import { AdmissionStatus } from '../../../shared/domain/enums/admission-status.enum.js'
import type { AdmissionApplicationListRow } from '../../application/domain/entities/admission-application.entity.js'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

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
  @Transform(({ obj, key }) => {
    const raw = (obj as Record<string, unknown>)[key]
    return raw === '' || raw === undefined ? undefined : Number(raw)
  })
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
