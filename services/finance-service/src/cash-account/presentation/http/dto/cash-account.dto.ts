import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  CASH_ACCOUNT_TYPES,
  type CashAccountType,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { CashAccountWithBalance } from '../../../domain/entities/cash-account.entity.js'

export class ListCashAccountsQueryDto {
  @ApiPropertyOptional({ enum: CASH_ACCOUNT_TYPES })
  @IsOptional()
  @IsIn(CASH_ACCOUNT_TYPES)
  type?: CashAccountType

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean
}

export class CreateCashAccountRequestDto {
  @ApiProperty({ example: 'BANK_BSI', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string

  @ApiProperty({ example: 'Bank BSI Operasional', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ enum: CASH_ACCOUNT_TYPES })
  @IsIn(CASH_ACCOUNT_TYPES)
  type!: CashAccountType

  @ApiPropertyOptional({ type: String, maxLength: 100, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankName?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 50, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  accountNumber?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  accountHolder?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  coaAccountId?: string | null

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class UpdateCashAccountRequestDto {
  @ApiPropertyOptional({ maxLength: 30 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ enum: CASH_ACCOUNT_TYPES })
  @IsOptional()
  @IsIn(CASH_ACCOUNT_TYPES)
  type?: CashAccountType

  @ApiPropertyOptional({ type: String, maxLength: 100, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankName?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 50, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  accountNumber?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 150, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  accountHolder?: string | null

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class SetCashAccountStatusRequestDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean
}

export class CashAccountResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KAS_TUNAI' }) code!: string
  @ApiProperty({ example: 'Kas Tunai Bendahara' }) name!: string
  @ApiProperty({ enum: CASH_ACCOUNT_TYPES }) type!: CashAccountType
  @ApiProperty({ type: String, nullable: true }) bankName!: string | null
  @ApiProperty({ type: String, nullable: true }) accountNumber!: string | null
  @ApiProperty({ type: String, nullable: true }) accountHolder!: string | null
  @ApiProperty({ format: 'uuid' }) coaAccountId!: string
  @ApiProperty() isDefault!: boolean
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 1500000 }) balance!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: CashAccountWithBalance): CashAccountResponseDto {
    const dto = new CashAccountResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.type = entity.type
    dto.bankName = entity.bankName
    dto.accountNumber = entity.accountNumber
    dto.accountHolder = entity.accountHolder
    dto.coaAccountId = entity.coaAccountId
    dto.isDefault = entity.isDefault
    dto.isActive = entity.isActive
    dto.balance = centsToNumber(entity.balanceCents)
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
