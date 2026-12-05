import { ConflictException } from '@nestjs/common'
import { ApiConflictException } from '../../core/filters/api-exception.js'
import type { PrismaService } from '../../core/database/prisma.service.js'
import { Prisma } from '../../generated/prisma/client.js'
import type {
  JournalAccountRule,
  JournalLineCandidate,
} from '../../shared/domain/journal-validation.policy.js'
import { parseRupiahToCents } from '../../shared/domain/money.policy.js'
import type {
  BalanceCheckOptions,
  BalancesSnapshot,
} from '../domain/ledger.port.js'

export interface AccountRuleWithCash extends JournalAccountRule {
  cashAccountId: string | null
}

type PrismaReaderClient = Prisma.TransactionClient | PrismaService

export async function loadAccountRules(
  client: PrismaReaderClient,
  accountIds: readonly string[],
  options?: { includeInactiveOrDeleted?: boolean },
): Promise<Map<string, AccountRuleWithCash>> {
  const uniqueIds = [...new Set(accountIds)]
  const includeAll = options?.includeInactiveOrDeleted ?? false
  const rows = await client.account.findMany({
    where: includeAll
      ? { id: { in: uniqueIds } }
      : { id: { in: uniqueIds }, deletedAt: null },
    select: {
      id: true,
      isPosting: true,
      isActive: true,
      cashAccount: { select: { id: true, deletedAt: true } },
    },
  })
  const map = new Map<string, AccountRuleWithCash>()
  for (const row of rows) {
    const linkedCash =
      row.cashAccount !== null &&
      (includeAll || row.cashAccount.deletedAt === null)
        ? row.cashAccount
        : null
    map.set(row.id, {
      id: row.id,
      isPosting: row.isPosting,
      isActive: row.isActive,
      isCashAccountCoa: linkedCash !== null,
      cashAccountId: linkedCash?.id ?? null,
    })
  }
  return map
}

export function collectTouchedEntities(
  lines: readonly JournalLineCandidate[],
  accountRules: ReadonlyMap<string, AccountRuleWithCash>,
  checkBalances?: boolean | BalanceCheckOptions,
): { cashAccountIds: string[]; fundIds: string[] } {
  const cashAccountSet = new Set<string>()
  const fundSet = new Set<string>()
  for (const line of lines) {
    const rule = accountRules.get(line.accountId)
    if (rule?.cashAccountId) {
      cashAccountSet.add(rule.cashAccountId)
      if (line.fundId) fundSet.add(line.fundId)
    }
  }
  if (typeof checkBalances === 'object') {
    for (const id of checkBalances.cashAccountIds ?? []) cashAccountSet.add(id)
    for (const id of checkBalances.fundIds ?? []) fundSet.add(id)
  }
  return { cashAccountIds: [...cashAccountSet], fundIds: [...fundSet] }
}

export async function readBalancesSnapshot(
  client: PrismaReaderClient,
  accounts: readonly string[],
  funds: readonly string[],
): Promise<BalancesSnapshot> {
  const uniqueAccounts = [...new Set(accounts)]
  const uniqueFunds = [...new Set(funds)]
  const cashAccountBalances = new Map<string, bigint>()
  const fundCashBalances = new Map<string, bigint>()

  if (uniqueAccounts.length > 0) {
    for (const id of uniqueAccounts) cashAccountBalances.set(id, 0n)
    const rows = await client.$queryRaw<
      { cash_account_id: string; balance: string }[]
    >`
      SELECT ca.id AS cash_account_id,
             COALESCE(SUM(jl.debit - jl.credit), 0)::text AS balance
      FROM cash_accounts ca
      LEFT JOIN journal_lines jl ON jl.account_id = ca.coa_account_id
      WHERE ca.id = ANY(${uniqueAccounts}::uuid[])
      GROUP BY ca.id
    `
    for (const row of rows) {
      cashAccountBalances.set(
        row.cash_account_id,
        parseRupiahToCents(row.balance),
      )
    }
  }

  if (uniqueFunds.length > 0) {
    for (const id of uniqueFunds) fundCashBalances.set(id, 0n)
    const rows = await client.$queryRaw<{ fund_id: string; balance: string }[]>`
      SELECT f.id AS fund_id,
             COALESCE(SUM(jl.debit - jl.credit), 0)::text AS balance
      FROM funds f
      LEFT JOIN journal_lines jl ON jl.fund_id = f.id
        AND EXISTS (
          SELECT 1 FROM cash_accounts ca WHERE ca.coa_account_id = jl.account_id
        )
      WHERE f.id = ANY(${uniqueFunds}::uuid[])
      GROUP BY f.id
    `
    for (const row of rows) {
      fundCashBalances.set(row.fund_id, parseRupiahToCents(row.balance))
    }
  }

  return { cashAccountBalances, fundCashBalances }
}

export async function verifyBalanceSufficiency(
  client: PrismaReaderClient,
  lines: readonly JournalLineCandidate[],
  accountRules: ReadonlyMap<string, AccountRuleWithCash>,
  checkBalances: boolean | BalanceCheckOptions,
): Promise<void> {
  if (!checkBalances) return

  const cashDeltaByAccount = new Map<string, bigint>()
  const cashDeltaByFund = new Map<string, bigint>()
  for (const line of lines) {
    const rule = accountRules.get(line.accountId)
    if (!rule?.cashAccountId) continue
    const delta = line.debitCents - line.creditCents
    cashDeltaByAccount.set(
      rule.cashAccountId,
      (cashDeltaByAccount.get(rule.cashAccountId) ?? 0n) + delta,
    )
    if (line.fundId) {
      cashDeltaByFund.set(
        line.fundId,
        (cashDeltaByFund.get(line.fundId) ?? 0n) + delta,
      )
    }
  }

  const targetCashAccountIds =
    typeof checkBalances === 'object'
      ? [...(checkBalances.cashAccountIds ?? [])]
      : [...cashDeltaByAccount.entries()]
          .filter(([, delta]) => delta < 0n)
          .map(([id]) => id)

  const targetFundIds =
    typeof checkBalances === 'object'
      ? [...(checkBalances.fundIds ?? [])]
      : [...cashDeltaByFund.entries()]
          .filter(([, delta]) => delta < 0n)
          .map(([id]) => id)

  if (targetCashAccountIds.length === 0 && targetFundIds.length === 0) return

  const snapshot = await readBalancesSnapshot(
    client,
    targetCashAccountIds,
    targetFundIds,
  )

  for (const id of targetCashAccountIds) {
    const current = snapshot.cashAccountBalances.get(id) ?? 0n
    if (current + (cashDeltaByAccount.get(id) ?? 0n) < 0n) {
      throw new ApiConflictException(
        'INSUFFICIENT_BALANCE',
        'Insufficient cash account balance',
      )
    }
  }

  for (const id of targetFundIds) {
    const current = snapshot.fundCashBalances.get(id) ?? 0n
    if (current + (cashDeltaByFund.get(id) ?? 0n) < 0n) {
      throw new ApiConflictException(
        'INSUFFICIENT_BALANCE',
        'Insufficient fund cash balance',
      )
    }
  }
}

export async function assertNoActiveSourceRef(
  client: Prisma.TransactionClient,
  sourceRef: string,
): Promise<void> {
  const existing = await client.journalEntry.findFirst({
    where: { sourceRef, status: 'POSTED' },
    select: { id: true },
  })
  if (existing) {
    throw new ApiConflictException(
      'DUPLICATE_SOURCE_REF',
      `Journal entry with sourceRef ${sourceRef} already exists`,
    )
  }
}

export async function assertReversibleEntry(
  client: Prisma.TransactionClient,
  journalEntryId: string,
): Promise<void> {
  const current = await client.journalEntry.findUnique({
    where: { id: journalEntryId },
    select: { status: true, sourceType: true },
  })
  if (current?.status === 'REVERSED') {
    throw new ConflictException('Journal entry has already been reversed')
  }
  if (current?.sourceType === 'REVERSAL') {
    throw new ConflictException('Cannot reverse a reversal entry')
  }
}
