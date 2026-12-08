import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator'

function emptyToNull({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return null
  }
  return value
}

export class UpdateSettingRequestDto {
  @ApiPropertyOptional({ example: 'PPI-MTs', maxLength: 40 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  institutionCode?: string

  @ApiPropertyOptional({ example: 'Bandung', maxLength: 80 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  defaultCity?: string

  @ApiPropertyOptional({ maxLength: 200 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  arabicInstitutionName?: string

  @ApiPropertyOptional({ maxLength: 200 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  institutionTitle?: string

  @ApiPropertyOptional({ maxLength: 2000 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  addressLines?: string

  @ApiPropertyOptional({ type: String, maxLength: 40, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(40)
  phone?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsEmail()
  @MaxLength(150)
  email?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(255)
  accreditationBar?: string | null

  @ApiPropertyOptional({ maxLength: 2000 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  closingMottoArabic?: string

  @ApiPropertyOptional({
    example: '{seq}/{inst}/{code}/{romanMonth}/{year}',
    maxLength: 120,
  })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  defaultNumberPattern?: string
}
