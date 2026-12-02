import { ApiProperty } from '@nestjs/swagger'
import { AcademicSetting } from '../../../../domain/entities/academic-setting.entity.js'

export class AcademicSettingResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440009' })
  id!: string

  @ApiProperty({
    description:
      'Weekdays school does not run, 0 (Sunday) to 6 (Saturday). ' +
      'Applied when a calendar is read; no entries are stored for them.',
    example: [0],
    type: [Number],
  })
  weeklyHolidays!: number[]

  @ApiProperty({
    description:
      'Pass mark used when neither the teaching assignment nor the curriculum ' +
      'sets one for a subject.',
    example: 75,
  })
  defaultPassingScore!: number

  @ApiProperty({ type: String, nullable: true })
  schoolName!: string | null

  @ApiProperty({ type: String, nullable: true })
  schoolAddress!: string | null

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string

  static fromDomain(entity: AcademicSetting): AcademicSettingResponseDto {
    const dto = new AcademicSettingResponseDto()
    dto.id = entity.id
    dto.weeklyHolidays = entity.weeklyHolidays
    dto.defaultPassingScore = entity.defaultPassingScore
    dto.schoolName = entity.schoolName
    dto.schoolAddress = entity.schoolAddress
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
