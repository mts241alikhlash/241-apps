import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'
import type {
  ExtracurricularRoster,
  ExtracurricularView,
} from '../../application/extracurricular.use-cases.js'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export class ExtracurricularSemesterQueryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  semesterId!: string
}

export class ExtracurricularScheduleDto {
  @ApiProperty({ type: Number, description: '1 = Senin … 7 = Ahad' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek!: number

  @ApiProperty({ type: String, example: '14:00' })
  @Matches(TIME)
  startTime!: string

  @ApiProperty({ type: String, example: '15:30' })
  @Matches(TIME)
  endTime!: string

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  place?: string | null
}

export class SaveExtracurricularDto {
  @ApiProperty({ type: String })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  supervisorEmployeeId?: string | null

  @ApiProperty({ type: () => [ExtracurricularScheduleDto] })
  @IsArray()
  @ArrayMaxSize(14)
  @ValidateNested({ each: true })
  @Type(() => ExtracurricularScheduleDto)
  schedules!: ExtracurricularScheduleDto[]
}

export class SaveExtracurricularMembersDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(2000)
  @IsUUID(undefined, { each: true })
  enrollmentIds!: string[]
}

export class ExtracurricularScheduleViewDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string
  @ApiProperty({ type: Number }) dayOfWeek!: number
  @ApiProperty({ type: String }) startTime!: string
  @ApiProperty({ type: String }) endTime!: string
  @ApiProperty({ type: String, nullable: true }) place!: string | null
}

export class ExtracurricularDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String, nullable: true }) description!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  supervisorEmployeeId!: string | null
  @ApiProperty({ type: () => [ExtracurricularScheduleViewDto] })
  schedules!: ExtracurricularScheduleViewDto[]
  @ApiProperty({ type: Number }) memberCount!: number

  static of(view: ExtracurricularView): ExtracurricularDto {
    return Object.assign(new ExtracurricularDto(), view)
  }
}

export class ExtracurricularListResponseDto {
  @ApiProperty({ type: () => [ExtracurricularDto] }) data!: ExtracurricularDto[]
}

export class ExtracurricularMembersResponseDto {
  @ApiProperty({ type: [String] }) data!: string[]
}

export class ExtracurricularRosterDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  supervisorEmployeeId!: string | null
  @ApiProperty({ type: [String] }) enrollmentIds!: string[]

  static of(view: ExtracurricularRoster): ExtracurricularRosterDto {
    return Object.assign(new ExtracurricularRosterDto(), view)
  }
}

export class ExtracurricularRosterListResponseDto {
  @ApiProperty({ type: () => [ExtracurricularRosterDto] })
  data!: ExtracurricularRosterDto[]
}
