import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import type {
  AccountType,
  CategoryDirection,
  CategoryScope,
} from '../../../shared/domain/enums.js'

export interface TransactionCategory {
  id: string
  fundId: string
  code: string
  name: string
  direction: CategoryDirection
  scope: CategoryScope
  coaAccountId: string
  isActive: boolean
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export function assertCategoryCoaAlignment(
  direction: CategoryDirection,
  coaType: AccountType,
): void {
  if (direction === 'INFLOW' && coaType !== 'REVENUE') {
    throw new ApiBadRequestException(
      'CATEGORY_COA_MISMATCH',
      'INFLOW transaction category must map to a REVENUE COA account',
    )
  }
  if (direction === 'OUTFLOW' && coaType !== 'EXPENSE') {
    throw new ApiBadRequestException(
      'CATEGORY_COA_MISMATCH',
      'OUTFLOW transaction category must map to an EXPENSE COA account',
    )
  }
}
