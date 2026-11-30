import { Transform, Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator'

export class ReportCardQueryDto {
  @IsOptional()
  @IsUUID()
  studentId?: string

  @IsOptional()
  @IsUUID()
  classroomId?: string

  @IsOptional()
  @Transform(({ value }): string[] | undefined => {
    if (Array.isArray(value)) return value as string[]
    if (typeof value === 'string') {
      const items = value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
      return items.length > 0 ? items : undefined
    }
    return undefined
  })
  @IsArray()
  @IsUUID(undefined, { each: true })
  classroomIds?: string[]

  @IsOptional()
  @IsUUID()
  semesterId?: string

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isPublished?: boolean

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10
}
