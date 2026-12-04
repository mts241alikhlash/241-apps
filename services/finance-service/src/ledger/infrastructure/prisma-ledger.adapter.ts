import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { periodOfDate } from '../../shared/domain/date.policy.js'
import type { DocPrefix } from '../../shared/domain/enums.js'
import { validateJournalLines } from '../../shared/domain/journal-validation.policy.js'
import {
  buildLedgerLockKeys,
  journalLockKey,
  periodLockKey,
  sourceRefLockKey,
} from '../../shared/domain/lock-keys.policy.js'
import {
  type BalancesSnapshot,
  ILedgerPort,
  type LedgerTx,
  type PostedJournal,
  type PostJournalInput,
  type ReverseJournalInput,
} from '../domain/ledger.port.js'
import {
  assertNoActiveSourceRef,
  assertReversibleEntry,
  collectTouchedEntities,
  loadAccountRules,
  readBalancesSnapshot,
  verifyBalanceSufficiency,
} from './prisma-ledger.reader.js'
import {
  acquireAdvisoryLocks,
  advanceDocumentSequence,
  buildReversedLines,
  insertJournalEntry,
  normalizeJournalLines,
  toPostedJournal,
  verifyOpenPeriod,
} from './prisma-ledger.writer.js'

@Injectable()
export class PrismaLedgerAdapter extends ILedgerPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async withTransaction<T>(fn: (tx: LedgerTx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((client) =>
      fn(client as unknown as LedgerTx),
    )
  }

  async assertOpenPeriod(tx: LedgerTx, date: Date): Promise<void> {
    await verifyOpenPeriod(
      tx as unknown as Prisma.TransactionClient,
      date,
      true,
    )
  }

  async nextDocumentNumber(
    tx: LedgerTx,
    prefix: DocPrefix,
    date: Date,
  ): Promise<string> {
    return advanceDocumentSequence(
      tx as unknown as Prisma.TransactionClient,
      prefix,
      date,
    )
  }

  async getBalancesSnapshot(
    accounts: readonly string[],
    funds: readonly string[],
    tx?: LedgerTx,
  ): Promise<BalancesSnapshot> {
    const client =
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    return readBalancesSnapshot(client, accounts, funds)
  }

  async postJournal(input: PostJournalInput): Promise<PostedJournal> {
    const description = input.description.trim()
    if (description.length === 0) {
      throw new BadRequestException('Journal description is required')
    }

    return this.runInTx(input.tx, async (client) => {
      const lines = normalizeJournalLines(input.lines)
      const accountRules = await loadAccountRules(
        client,
        lines.map((line) => line.accountId),
      )
      validateJournalLines(lines, accountRules)

      const { cashAccountIds, fundIds } = collectTouchedEntities(
        lines,
        accountRules,
        input.checkBalances,
      )
      const { year, month } = periodOfDate(input.entryDate)
      await acquireAdvisoryLocks(
        client,
        buildLedgerLockKeys({
          period: { year, month },
          cashAccountIds,
          fundIds,
          extraKeys: input.sourceRef ? [sourceRefLockKey(input.sourceRef)] : [],
        }),
      )
      await verifyOpenPeriod(client, input.entryDate, false)

      if (input.sourceRef) {
        await assertNoActiveSourceRef(client, input.sourceRef)
      }

      if (input.checkBalances) {
        await verifyBalanceSufficiency(
          client,
          lines,
          accountRules,
          input.checkBalances,
        )
      }

      const entryNumber =
        input.entryNumber ??
        (await advanceDocumentSequence(
          client,
          input.docPrefix ?? 'JU',
          input.entryDate,
        ))

      const created = await insertJournalEntry(client, {
        entryNumber,
        entryDate: input.entryDate,
        description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: input.sourceRef ?? null,
        reversesEntryId: null,
        createdBy: input.createdBy,
        lines,
      })
      return toPostedJournal(created)
    })
  }

  async reverseJournal(input: ReverseJournalInput): Promise<PostedJournal> {
    return this.runInTx(input.tx, async (client) => {
      const original = await client.journalEntry.findUnique({
        where: { id: input.journalEntryId },
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      })
      if (!original) {
        throw new NotFoundException('Journal entry not found')
      }

      const accountRules = await loadAccountRules(
        client,
        original.lines.map((line) => line.accountId),
        { includeInactiveOrDeleted: true },
      )
      const reversalDate = input.reversalDate ?? original.entryDate
      const reversedLines = buildReversedLines(original.lines)
      validateJournalLines(reversedLines, accountRules, {
        allowInactiveOrDeleted: true,
      })

      const { cashAccountIds, fundIds } = collectTouchedEntities(
        reversedLines,
        accountRules,
        true,
      )
      const origPeriod = periodOfDate(original.entryDate)
      const revPeriod = periodOfDate(reversalDate)
      await acquireAdvisoryLocks(
        client,
        buildLedgerLockKeys({
          cashAccountIds,
          fundIds,
          extraKeys: [
            journalLockKey(original.id),
            periodLockKey(origPeriod.year, origPeriod.month),
            periodLockKey(revPeriod.year, revPeriod.month),
          ],
        }),
      )

      await assertReversibleEntry(client, original.id)

      await verifyOpenPeriod(client, original.entryDate, false)
      if (revPeriod.periodKey !== origPeriod.periodKey) {
        await verifyOpenPeriod(client, reversalDate, false)
      }

      if (input.checkBalances ?? true) {
        await verifyBalanceSufficiency(
          client,
          reversedLines,
          accountRules,
          true,
        )
      }

      const entryNumber = await advanceDocumentSequence(
        client,
        'JU',
        reversalDate,
      )
      const reversalEntry = await insertJournalEntry(client, {
        entryNumber,
        entryDate: reversalDate,
        description:
          input.description?.trim() || `Reversal of ${original.entryNumber}`,
        sourceType: 'REVERSAL',
        sourceId: original.sourceId,
        sourceRef: null,
        reversesEntryId: original.id,
        createdBy: input.reversedBy,
        lines: reversedLines,
      })

      await client.journalEntry.update({
        where: { id: original.id },
        data: { status: 'REVERSED', reversedByEntryId: reversalEntry.id },
      })
      return toPostedJournal(reversalEntry)
    })
  }

  private async runInTx<T>(
    tx: LedgerTx | undefined,
    fn: (client: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    if (tx) {
      return fn(tx as unknown as Prisma.TransactionClient)
    }
    return this.prisma.$transaction((client) => fn(client))
  }
}
