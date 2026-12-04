import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { FundKind, FundRestriction } from '../../../shared/domain/enums.js'

export interface Fund {
  id: string
  code: string
  name: string
  restriction: FundRestriction
  kind: FundKind
  description: string | null
  isSystem: boolean
  isActive: boolean
  sortOrder: number
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface FundWithBalance extends Fund {
  cashBalanceCents: bigint
}

export interface FundUsage {
  hasCategories: boolean
  hasJournalLines: boolean
  hasCashTransactions: boolean
  hasCashTransfers: boolean
  hasFundTransfers: boolean
}

export function assertFundMutableOnSystem(
  fund: Fund,
  patch: {
    code?: string
    kind?: FundKind
    restriction?: FundRestriction
    isActive?: boolean
  },
): void {
  if (!fund.isSystem) return

  const structuralChanged =
    (patch.code !== undefined && patch.code !== fund.code) ||
    (patch.kind !== undefined && patch.kind !== fund.kind) ||
    (patch.restriction !== undefined &&
      patch.restriction !== fund.restriction) ||
    patch.isActive === false

  if (structuralChanged) {
    throw new ApiConflictException(
      'SYSTEM_FUND_IMMUTABLE',
      `System fund ${fund.code} cannot have its code, kind, restriction, or active status altered`,
    )
  }
}

export function assertSystemFundDeletable(fund: Fund): void {
  if (fund.isSystem) {
    throw new ApiConflictException(
      'SYSTEM_FUND_IMMUTABLE',
      `System fund ${fund.code} cannot be deleted`,
    )
  }
}
