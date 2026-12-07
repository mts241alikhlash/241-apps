import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'

export class ListSignersQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  includeInactive?: boolean
}

export class CreateSignerRequestDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  employeeId?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  userId?: string | null

  @ApiProperty({ example: 'H. Ahmad Fauzi, S.Pd.I.', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ example: 'Kepala Madrasah', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string

  @ApiPropertyOptional({ type: String, maxLength: 50, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nip?: string | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isDefault?: boolean

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class UpdateSignerRequestDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  employeeId?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  userId?: string | null

  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string

  @ApiPropertyOptional({ type: String, maxLength: 50, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nip?: string | null

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isDefault?: boolean

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}
