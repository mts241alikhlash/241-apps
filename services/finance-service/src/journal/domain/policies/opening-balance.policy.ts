import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { FundRestriction } from '../../../shared/domain/enums.js'

const NET_ASSET_UNRESTRICTED_CODE = '3101'
const NET_ASSET_RESTRICTED_CODE = '3201'
const OPENING_OFFSET_MEMO = 'Auto-offset opening balance equity'

export interface NormalizedOpeningLine {
  accountId: string
  fundId: string | null
  debitCents: bigint
  creditCents: bigint
  memo: string | null
}

export interface OpeningBalanceBucket {
  restriction: FundRestriction
  fundId: string | null
  netCents: bigint
}

export function validateOpeningBalanceLineAmounts(
  lines: readonly NormalizedOpeningLine[],
): void {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNumber = i + 1
    if (line.debitCents < 0n || line.creditCents < 0n) {
      throw new ApiBadRequestException(
        'UNBALANCED_JOURNAL',
        `Line ${lineNumber} cannot have negative debit or credit`,
      )
    }
    if (line.debitCents > 0n && line.creditCents > 0n) {
      throw new ApiBadRequestException(
        'UNBALANCED_JOURNAL',
        `Line ${lineNumber} cannot have both debit and credit greater than zero`,
      )
    }
    if (line.debitCents === 0n && line.creditCents === 0n) {
      throw new ApiBadRequestException(
        'UNBALANCED_JOURNAL',
        `Line ${lineNumber} must have either debit or credit greater than zero`,
      )
    }
  }
}

export function validateOpeningBalanceReferences(
  lines: readonly NormalizedOpeningLine[],
  accountsById: ReadonlyMap<string, Account>,
  fundsById: ReadonlyMap<string, Fund>,
): void {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNumber = i + 1
    const account = accountsById.get(line.accountId)
    if (!account) {
      throw new NotFoundException(
        `Line ${lineNumber} references an unknown account`,
      )
    }
    if (!account.isActive) {
      throw new BadRequestException(
        `Line ${lineNumber} references an inactive account`,
      )
    }
    if (!account.isPosting) {
      throw new BadRequestException(
        `Line ${lineNumber} must reference a posting account`,
      )
    }
    if (
      account.code === NET_ASSET_UNRESTRICTED_CODE ||
      account.code === NET_ASSET_RESTRICTED_CODE
    ) {
      throw new BadRequestException(
        'Opening balance lines cannot target net asset accounts 3101 or 3201 directly',
      )
    }

    if (line.fundId) {
      const fund = fundsById.get(line.fundId)
      if (!fund) {
        throw new NotFoundException(
          `Line ${lineNumber} references an unknown fund`,
        )
      }
      if (fund.kind === 'SAVINGS') {
        throw new ApiConflictException(
          'SAVINGS_OPENING_USE_SUBLEDGER',
          'Opening balance for savings fund must be entered through student savings subledger',
        )
      }
      if (!fund.isActive) {
        throw new BadRequestException(
          `Line ${lineNumber} references an inactive fund`,
        )
      }
    }
  }
}

export function computeOpeningBalanceBuckets(
  lines: readonly NormalizedOpeningLine[],
  fundsById: ReadonlyMap<string, Fund>,
): OpeningBalanceBucket[] {
  const buckets = new Map<string, OpeningBalanceBucket>()
  for (const line of lines) {
    const fund = line.fundId ? fundsById.get(line.fundId) : undefined
    const restriction: FundRestriction = fund
      ? fund.restriction
      : 'UNRESTRICTED'
    const fundId = line.fundId ?? null
    const key = `${restriction}:${fundId ?? ''}`
    const current = buckets.get(key)
    const delta = line.debitCents - line.creditCents
    if (current) {
      current.netCents += delta
    } else {
      buckets.set(key, { restriction, fundId, netCents: delta })
    }
  }
  return [...buckets.values()].filter((bucket) => bucket.netCents !== 0n)
}

export function buildOpeningBalanceOffsetLines(
  buckets: readonly OpeningBalanceBucket[],
  unrestrictedAccountId: string | null,
  restrictedAccountId: string | null,
): PostJournalLineInput[] {
  return buckets.map((bucket) => {
    const accountId =
      bucket.restriction === 'RESTRICTED'
        ? restrictedAccountId
        : unrestrictedAccountId
    if (!accountId) {
      throw new NotFoundException(
        `System net asset account for ${bucket.restriction} is missing`,
      )
    }
    return {
      accountId,
      fundId: bucket.fundId,
      debitCents: bucket.netCents < 0n ? -bucket.netCents : 0n,
      creditCents: bucket.netCents > 0n ? bucket.netCents : 0n,
      memo: OPENING_OFFSET_MEMO,
    }
  })
}
