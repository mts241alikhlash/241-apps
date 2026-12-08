import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  DISPOSITION_STATUSES,
  type DispositionStatus,
} from '../../../../shared/domain/enums.js'
import {
  emptyToNull,
  emptyToUndefined,
} from '../../../../shared/presentation/http/dto-transforms.js'

export class CreateDispositionRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  assigneeUserId!: string

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(150)
  assigneeName?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(150)
  assigneePosition?: string | null

  @ApiProperty({ example: 'Mohon hadiri rapat koordinasi dan laporkan hasil' })
  @IsString()
  @IsNotEmpty()
  instruction!: string

  @ApiPropertyOptional({
    type: String,
    example: '2026-12-10',
    nullable: true,
  })
  @IsOptional()
  @Transform(emptyToNull)
  @IsDateString()
  dueDate?: string | null
}

export class UpdateDispositionRequestDto {
  @ApiPropertyOptional({ example: 'Tindak lanjuti bersama wakamad' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  instruction?: string

  @ApiPropertyOptional({
    type: String,
    example: '2026-12-15',
    nullable: true,
  })
  @IsOptional()
  @Transform(emptyToNull)
  @IsDateString()
  dueDate?: string | null

  @ApiPropertyOptional({ enum: DISPOSITION_STATUSES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(DISPOSITION_STATUSES)
  status?: DispositionStatus

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  completionNote?: string | null
}

export class ListMyDispositionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DISPOSITION_STATUSES })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(DISPOSITION_STATUSES)
  status?: DispositionStatus

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(150)
  search?: string
}

export class UpdateMyDispositionRequestDto {
  @ApiPropertyOptional({ enum: DISPOSITION_STATUSES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(DISPOSITION_STATUSES)
  status?: DispositionStatus

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  completionNote?: string | null
}
