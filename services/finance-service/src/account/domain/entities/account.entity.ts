import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type {
  AccountType,
  FundRestriction,
  NormalBalance,
} from '../../../shared/domain/enums.js'

export interface Account {
  id: string
  code: string
  name: string
  type: AccountType
  normalBalance: NormalBalance
  restriction: FundRestriction | null
  parentId: string | null
  isPosting: boolean
  isSystem: boolean
  isActive: boolean
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface AccountUsage {
  hasChildren: boolean
  hasCashAccount: boolean
  hasCategories: boolean
  hasJournalLines: boolean
}

export function defaultNormalBalanceFor(type: AccountType): NormalBalance {
  return type === 'ASSET' || type === 'EXPENSE' ? 'DEBIT' : 'CREDIT'
}

export function assertAccountMutableOnSystem(
  account: Account,
  patch: {
    code?: string
    type?: AccountType
    normalBalance?: NormalBalance
    restriction?: FundRestriction | null
    parentId?: string | null
    isPosting?: boolean
    isActive?: boolean
  },
): void {
  if (!account.isSystem) return

  const structuralChanged =
    (patch.code !== undefined && patch.code !== account.code) ||
    (patch.type !== undefined && patch.type !== account.type) ||
    (patch.normalBalance !== undefined &&
      patch.normalBalance !== account.normalBalance) ||
    (patch.restriction !== undefined &&
      patch.restriction !== account.restriction) ||
    (patch.parentId !== undefined && patch.parentId !== account.parentId) ||
    (patch.isPosting !== undefined && patch.isPosting !== account.isPosting) ||
    patch.isActive === false

  if (structuralChanged) {
    throw new ApiConflictException(
      'SYSTEM_ACCOUNT_IMMUTABLE',
      `System account ${account.code} cannot have its code, type, hierarchy, posting flag, or active status altered`,
    )
  }
}

export function assertSystemAccountDeletable(account: Account): void {
  if (account.isSystem) {
    throw new ApiConflictException(
      'SYSTEM_ACCOUNT_IMMUTABLE',
      `System account ${account.code} cannot be deleted`,
    )
  }
}
