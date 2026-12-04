import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import { assertPositiveCents } from '../../../shared/domain/money.policy.js'
import type { FeeTypeRecord } from '../entities/fee-config.entity.js'
import type { FeePackageItemRepoInput } from '../repositories/fee-config.repository.js'

export interface FeeTypeRefCheckInput {
  fund: Fund | null
  category: TransactionCategory | null
  receivableCoa: Account | null
  revenueCoa: Account | null
  checkActive: {
    fund: boolean
    category: boolean
    receivableCoa: boolean
    revenueCoa: boolean
  }
}

export function validateFeeTypeRefs(input: FeeTypeRefCheckInput): void {
  const { fund, category, receivableCoa, revenueCoa, checkActive } = input

  if (!fund) {
    throw new NotFoundException('Fund not found')
  }
  if (fund.kind === 'SAVINGS') {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Fee type cannot reference a SAVINGS fund',
    )
  }
  if (checkActive.fund && !fund.isActive) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Fund is inactive',
    )
  }

  if (!category) {
    throw new NotFoundException('Transaction category not found')
  }
  if (category.fundId !== fund.id) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Transaction category does not belong to the selected fund',
    )
  }
  if (category.direction !== 'INFLOW') {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Fee type must reference an INFLOW transaction category',
    )
  }
  if (checkActive.category && !category.isActive) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Transaction category is inactive',
    )
  }

  if (!receivableCoa) {
    throw new NotFoundException('Receivable COA account not found')
  }
  if (
    receivableCoa.type !== 'ASSET' ||
    !receivableCoa.isPosting ||
    (checkActive.receivableCoa && !receivableCoa.isActive)
  ) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Receivable COA account must be an active posting ASSET account',
    )
  }

  if (!revenueCoa) {
    throw new NotFoundException('Revenue COA account not found')
  }
  if (
    revenueCoa.type !== 'REVENUE' ||
    !revenueCoa.isPosting ||
    (checkActive.revenueCoa && !revenueCoa.isActive)
  ) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Revenue COA account must be an active posting REVENUE account',
    )
  }
}

export function normalizeAndValidatePackageItems(
  items: readonly {
    feeTypeId: string
    amountCents: bigint
    sortOrder?: number
  }[],
): FeePackageItemRepoInput[] {
  if (items.length === 0) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Fee package must contain at least one item',
    )
  }

  const seenFeeTypeIds = new Set<string>()
  return items.map((item, index) => {
    if (seenFeeTypeIds.has(item.feeTypeId)) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        'Duplicate feeTypeId in package items',
      )
    }
    seenFeeTypeIds.add(item.feeTypeId)
    assertPositiveCents(item.amountCents, 'amount')
    const sortOrder = item.sortOrder ?? index
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new BadRequestException('sortOrder must be a non-negative integer')
    }
    return {
      feeTypeId: item.feeTypeId,
      amountCents: item.amountCents,
      sortOrder,
    }
  })
}

export function assertPackageFeeTypesValid(
  items: readonly { feeTypeId: string }[],
  feeTypes: readonly FeeTypeRecord[],
  checkActive: boolean,
): void {
  const byId = new Map(feeTypes.map((ft) => [ft.id, ft]))
  for (const item of items) {
    const feeType = byId.get(item.feeTypeId)
    if (!feeType) {
      throw new NotFoundException('Fee type not found')
    }
    if (checkActive && !feeType.isActive) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        `Fee type ${feeType.code} is inactive`,
      )
    }
  }
}

export function assertValidMaxInstallmentSemesters(value: number): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'maxInstallmentSemesters must be at least 1',
    )
  }
}
