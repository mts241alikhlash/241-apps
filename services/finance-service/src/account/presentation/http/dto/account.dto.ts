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
  ACCOUNT_TYPES,
  type AccountType,
  FUND_RESTRICTIONS,
  type FundRestriction,
  NORMAL_BALANCES,
  type NormalBalance,
} from '../../../../shared/domain/enums.js'
import type { Account } from '../../../domain/entities/account.entity.js'

export class ListAccountsQueryDto {
  @ApiPropertyOptional({ enum: ACCOUNT_TYPES })
  @IsOptional()
  @IsIn(ACCOUNT_TYPES)
  type?: AccountType

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isPosting?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class CreateAccountRequestDto {
  @ApiProperty({ example: '1105', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code!: string

  @ApiProperty({ example: 'Kas Kecil', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ enum: ACCOUNT_TYPES })
  @IsIn(ACCOUNT_TYPES)
  type!: AccountType

  @ApiPropertyOptional({ enum: NORMAL_BALANCES })
  @IsOptional()
  @IsIn(NORMAL_BALANCES)
  normalBalance?: NormalBalance

  @ApiPropertyOptional({ enum: FUND_RESTRICTIONS, nullable: true })
  @IsOptional()
  @IsIn(FUND_RESTRICTIONS)
  restriction?: FundRestriction | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  parentId?: string | null

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPosting?: boolean

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class UpdateAccountRequestDto {
  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ enum: ACCOUNT_TYPES })
  @IsOptional()
  @IsIn(ACCOUNT_TYPES)
  type?: AccountType

  @ApiPropertyOptional({ enum: NORMAL_BALANCES })
  @IsOptional()
  @IsIn(NORMAL_BALANCES)
  normalBalance?: NormalBalance

  @ApiPropertyOptional({ enum: FUND_RESTRICTIONS, nullable: true })
  @IsOptional()
  @IsIn(FUND_RESTRICTIONS)
  restriction?: FundRestriction | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  parentId?: string | null

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPosting?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class SetAccountStatusRequestDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean
}

export class AccountResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: '1101' }) code!: string
  @ApiProperty({ example: 'Kas Tunai Bendahara' }) name!: string
  @ApiProperty({ enum: ACCOUNT_TYPES }) type!: AccountType
  @ApiProperty({ enum: NORMAL_BALANCES }) normalBalance!: NormalBalance
  @ApiProperty({ enum: FUND_RESTRICTIONS, nullable: true })
  restriction!: FundRestriction | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  parentId!: string | null
  @ApiProperty() isPosting!: boolean
  @ApiProperty() isSystem!: boolean
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: Account): AccountResponseDto {
    const dto = new AccountResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.type = entity.type
    dto.normalBalance = entity.normalBalance
    dto.restriction = entity.restriction
    dto.parentId = entity.parentId
    dto.isPosting = entity.isPosting
    dto.isSystem = entity.isSystem
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
