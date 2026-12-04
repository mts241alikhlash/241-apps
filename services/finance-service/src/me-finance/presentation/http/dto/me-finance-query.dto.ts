import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsUUID,
  ValidateIf,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import { toBoolean } from '@mts241alikhlash/nest-core/validators'
import {
  BILL_SORT_KEYS,
  type BillSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../../bill/domain/repositories/bill.repository.js'
import {
  PAYMENT_SORT_KEYS,
  type PaymentSortKey,
} from '../../../../payment/domain/repositories/payment.repository.js'
import {
  SAVINGS_TX_SORT_KEYS,
  type SavingsTxSortKey,
} from '../../../../savings/domain/repositories/savings.repository.js'
import {
  BILL_STATUSES,
  type BillStatus,
  PAYMENT_STATUSES,
  type PaymentStatus,
  SAVINGS_TX_STATUSES,
  type SavingsTxStatus,
  SAVINGS_TX_TYPES,
  type SavingsTxType,
} from '../../../../shared/domain/enums.js'

export class MeBillsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BILL_SORT_KEYS, default: 'issueDate' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(BILL_SORT_KEYS)
  sortBy?: BillSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ enum: BILL_STATUSES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(BILL_STATUSES)
  status?: BillStatus

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) =>
    obj[key] === null ? null : toBoolean(obj[key]),
  )
  @IsBoolean()
  overdueOnly?: boolean

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  academicYearId?: string
}

export class MePaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PAYMENT_SORT_KEYS, default: 'paymentDate' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(PAYMENT_SORT_KEYS)
  sortBy?: PaymentSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ enum: PAYMENT_STATUSES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(PAYMENT_STATUSES)
  status?: PaymentStatus
}

export class MeSavingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: SAVINGS_TX_SORT_KEYS,
    default: 'transactionDate',
  })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_SORT_KEYS)
  sortBy?: SavingsTxSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ enum: SAVINGS_TX_TYPES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_TYPES)
  type?: SavingsTxType

  @ApiPropertyOptional({ enum: SAVINGS_TX_STATUSES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(SAVINGS_TX_STATUSES)
  status?: SavingsTxStatus

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  toDate?: string
}
