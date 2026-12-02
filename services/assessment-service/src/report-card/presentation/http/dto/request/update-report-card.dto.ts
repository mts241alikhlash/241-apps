import { IsOptional, IsString } from 'class-validator'

export class UpdateReportCardDto {
  @IsOptional()
  @IsString()
  employeeNote?: string
}
