import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { JournalSourceType } from '../../../../shared/domain/enums.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { PostedIntegrationJournalRef } from '../../../domain/entities/integration.entity.js'
import { payrollPeriodAdvisoryLockKey } from '../../../domain/policies/payroll-queue.policy.js'
import { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'

@Injectable()
export class PrismaIntegrationJournalRepository extends IIntegrationJournalRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPostedBySourceRefs(
    sourceType: JournalSourceType,
    sourceRefs: readonly string[],
    tx?: LedgerTx,
  ): Promise<PostedIntegrationJournalRef[]> {
    const uniqueRefs = [...new Set(sourceRefs)]
    if (uniqueRefs.length === 0) return []

    const client =
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    const rows = await client.journalEntry.findMany({
      where: {
        sourceType,
        status: 'POSTED',
        sourceRef: { in: uniqueRefs },
      },
      select: {
        id: true,
        entryNumber: true,
        sourceId: true,
        sourceRef: true,
        lines: {
          select: {
            debit: true,
            credit: true,
            account: {
              select: {
                code: true,
                cashAccount: { select: { id: true } },
              },
            },
          },
        },
      },
    })

    return rows
      .filter((row): row is typeof row & { sourceRef: string } =>
        Boolean(row.sourceRef),
      )
      .map((row) => {
        const cashNetOutflowCents = row.lines.reduce((sum, line) => {
          const isCashCoa =
            line.account.cashAccount !== null ||
            line.account.code.startsWith('11')
          if (!isCashCoa) return sum
          return (
            sum +
            parseRupiahToCents(line.credit.toString()) -
            parseRupiahToCents(line.debit.toString())
          )
        }, 0n)

        return {
          id: row.id,
          entryNumber: row.entryNumber,
          sourceId: row.sourceId,
          sourceRef: row.sourceRef,
          cashNetOutflowCents,
        }
      })
  }

  async acquirePayrollPeriodLock(
    year: number,
    month: number,
    tx: LedgerTx,
  ): Promise<void> {
    const key = payrollPeriodAdvisoryLockKey(year, month)
    const client = tx as unknown as Prisma.TransactionClient
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`
  }
}
