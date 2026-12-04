import { randomUUID } from 'node:crypto'
import { ApiConflictException } from '../../core/filters/api-exception.js'
import { Prisma } from '../../generated/prisma/client.js'
import { periodOfDate } from '../../shared/domain/date.policy.js'
import type { DocPrefix } from '../../shared/domain/enums.js'
import type { JournalLineCandidate } from '../../shared/domain/journal-validation.policy.js'
import {
  periodLockKey,
  sortLockKeys,
} from '../../shared/domain/lock-keys.policy.js'
import {
  centsToDecimalString,
  parseRupiahToCents,
} from '../../shared/domain/money.policy.js'
import type {
  PostedJournal,
  PostJournalInput,
  PostJournalLineInput,
} from '../domain/ledger.port.js'

export type JournalEntryWithLines = Prisma.JournalEntryGetPayload<{
  include: { lines: true }
}>

export function normalizeJournalLines(
  lines: readonly PostJournalLineInput[],
): JournalLineCandidate[] {
  return lines.map((line) => ({
    accountId: line.accountId,
    fundId: line.fundId ?? null,
    categoryId: line.categoryId ?? null,
    debitCents: line.debitCents,
    creditCents: line.creditCents,
    memo: line.memo ?? null,
  }))
}

export function buildReversedLines(
  lines: JournalEntryWithLines['lines'],
): JournalLineCandidate[] {
  return lines.map((line) => ({
    accountId: line.accountId,
    fundId: line.fundId,
    categoryId: line.categoryId,
    debitCents: parseRupiahToCents(line.credit.toString()),
    creditCents: parseRupiahToCents(line.debit.toString()),
    memo: line.memo,
  }))
}

export function toPostedJournal(entry: JournalEntryWithLines): PostedJournal {
  return {
    id: entry.id,
    entryNumber: entry.entryNumber,
    entryDate: entry.entryDate,
    description: entry.description,
    sourceType: entry.sourceType,
    sourceId: entry.sourceId,
    sourceRef: entry.sourceRef,
    status: entry.status,
    reversesEntryId: entry.reversesEntryId,
    reversedByEntryId: entry.reversedByEntryId,
    createdBy: entry.createdBy,
    createdAt: entry.createdAt,
    lines: entry.lines.map((line) => ({
      id: line.id,
      lineOrder: line.lineOrder,
      accountId: line.accountId,
      fundId: line.fundId,
      categoryId: line.categoryId,
      debitCents: parseRupiahToCents(line.debit.toString()),
      creditCents: parseRupiahToCents(line.credit.toString()),
      memo: line.memo,
    })),
  }
}

export async function acquireAdvisoryLocks(
  client: Prisma.TransactionClient,
  keys: readonly string[],
): Promise<void> {
  for (const key of sortLockKeys(keys)) {
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`
  }
}

export async function verifyOpenPeriod(
  client: Prisma.TransactionClient,
  date: Date,
  lockPeriod: boolean,
): Promise<void> {
  const { year, month } = periodOfDate(date)
  if (lockPeriod) {
    await acquireAdvisoryLocks(client, [periodLockKey(year, month)])
  }
  const period = await client.fiscalPeriod.upsert({
    where: { year_month: { year, month } },
    create: { id: randomUUID(), year, month, status: 'OPEN' },
    update: {},
  })
  if (period.status === 'CLOSED') {
    throw new ApiConflictException(
      'PERIOD_CLOSED',
      `Fiscal period ${year}-${String(month).padStart(2, '0')} is closed`,
    )
  }
}

export async function advanceDocumentSequence(
  client: Prisma.TransactionClient,
  prefix: DocPrefix,
  date: Date,
): Promise<string> {
  const { periodKey } = periodOfDate(date)
  const rows = await client.$queryRaw<{ last_value: number }[]>`
    INSERT INTO "document_sequences" ("id", "prefix", "period_key", "last_value", "updated_at")
    VALUES (${randomUUID()}::uuid, ${prefix}, ${periodKey}, 1, NOW())
    ON CONFLICT ("prefix", "period_key")
    DO UPDATE SET
      "last_value" = "document_sequences"."last_value" + 1,
      "updated_at" = NOW()
    RETURNING "last_value"
  `
  const value = rows[0]?.last_value
  if (value === undefined) {
    throw new Error(
      `Failed to advance document sequence ${prefix}-${periodKey}`,
    )
  }
  return `${prefix}-${periodKey}-${String(value).padStart(4, '0')}`
}

function isSourceRefUniqueViolation(
  error: Prisma.PrismaClientKnownRequestError,
): boolean {
  const target = error.meta?.target
  if (Array.isArray(target)) {
    return target.includes('source_ref') || target.includes('sourceRef')
  }
  if (typeof target === 'string' && target.includes('source_ref')) {
    return true
  }
  const adapterError = error.meta?.driverAdapterError as
    | {
        cause?: {
          constraint?: { fields?: string[] }
          originalMessage?: string
        }
      }
    | undefined
  const fields = adapterError?.cause?.constraint?.fields
  if (Array.isArray(fields) && fields.includes('source_ref')) {
    return true
  }
  return (
    adapterError?.cause?.originalMessage?.includes(
      'journal_entries_source_ref_posted_key',
    ) === true ||
    error.message.includes('journal_entries_source_ref_posted_key')
  )
}

export async function insertJournalEntry(
  client: Prisma.TransactionClient,
  data: {
    entryNumber: string
    entryDate: Date
    description: string
    sourceType: PostJournalInput['sourceType']
    sourceId: string | null
    sourceRef: string | null
    reversesEntryId: string | null
    createdBy: string
    lines: readonly JournalLineCandidate[]
  },
): Promise<JournalEntryWithLines> {
  try {
    return await client.journalEntry.create({
      data: {
        id: randomUUID(),
        entryNumber: data.entryNumber,
        entryDate: data.entryDate,
        description: data.description,
        sourceType: data.sourceType,
        sourceId: data.sourceId,
        sourceRef: data.sourceRef,
        status: 'POSTED',
        reversesEntryId: data.reversesEntryId,
        createdBy: data.createdBy,
        lines: {
          create: data.lines.map((line, index) => ({
            id: randomUUID(),
            lineOrder: index + 1,
            accountId: line.accountId,
            fundId: line.fundId,
            categoryId: line.categoryId ?? null,
            debit: centsToDecimalString(line.debitCents),
            credit: centsToDecimalString(line.creditCents),
            memo: line.memo ?? null,
          })),
        },
      },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      data.sourceRef &&
      isSourceRefUniqueViolation(error)
    ) {
      throw new ApiConflictException(
        'DUPLICATE_SOURCE_REF',
        `Journal entry with sourceRef ${data.sourceRef} already exists`,
      )
    }
    throw error
  }
}
