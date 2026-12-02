import { IsOptional, IsString, IsUUID } from 'class-validator'

export class GenerateReportCardDto {
  @IsUUID()
  enrollmentId!: string

  @IsOptional()
  @IsString()
  employeeNote?: string
}
