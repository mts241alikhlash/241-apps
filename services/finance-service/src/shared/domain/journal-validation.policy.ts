import { BadRequestException } from '@nestjs/common'
import { ApiBadRequestException } from '../../core/filters/api-exception.js'
import { sumCents } from './money.policy.js'

export interface JournalLineCandidate {
  accountId: string
  fundId: string | null
  categoryId?: string | null
  debitCents: bigint
  creditCents: bigint
  memo?: string | null
}

export interface JournalAccountRule {
  id: string
  isPosting: boolean
  isActive: boolean
  isCashAccountCoa: boolean
}

export interface ValidateJournalOptions {
  allowInactiveOrDeleted?: boolean
}

export function validateJournalLines(
  lines: readonly JournalLineCandidate[],
  accountsById: ReadonlyMap<string, JournalAccountRule>,
  options?: ValidateJournalOptions,
): { totalDebitCents: bigint; totalCreditCents: bigint } {
  if (lines.length < 2) {
    throw new ApiBadRequestException(
      'UNBALANCED_JOURNAL',
      'Journal entry must contain at least 2 lines',
    )
  }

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

    const account = accountsById.get(line.accountId)
    if (!account) {
      throw new BadRequestException(
        `Line ${lineNumber} references an unknown account`,
      )
    }

    if (!options?.allowInactiveOrDeleted && !account.isActive) {
      throw new BadRequestException(
        `Line ${lineNumber} references an inactive account`,
      )
    }

    if (!options?.allowInactiveOrDeleted && !account.isPosting) {
      throw new BadRequestException(
        `Line ${lineNumber} must reference a posting account`,
      )
    }

    if (account.isCashAccountCoa && !line.fundId) {
      throw new BadRequestException(
        `Line ${lineNumber} references a cash account and must specify fundId`,
      )
    }
  }

  const totalDebitCents = sumCents(lines.map((line) => line.debitCents))
  const totalCreditCents = sumCents(lines.map((line) => line.creditCents))

  if (totalDebitCents !== totalCreditCents) {
    throw new ApiBadRequestException(
      'UNBALANCED_JOURNAL',
      'Total debit must equal total credit',
    )
  }

  return { totalDebitCents, totalCreditCents }
}
