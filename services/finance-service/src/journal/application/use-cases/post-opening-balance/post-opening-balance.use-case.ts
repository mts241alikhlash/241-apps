import { BadRequestException, Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import {
  buildOpeningBalanceOffsetLines,
  computeOpeningBalanceBuckets,
  type NormalizedOpeningLine,
  validateOpeningBalanceLineAmounts,
  validateOpeningBalanceReferences,
} from '../../../domain/policies/opening-balance.policy.js'
import { safeWriteJournalAudit } from '../../services/journal-audit.helper.js'

export interface OpeningBalanceLineInput {
  accountId: string
  fundId?: string | null
  debitCents: bigint
  creditCents: bigint
  memo?: string | null
}

export interface PostOpeningBalanceInput {
  entryDate: Date
  description: string
  lines: readonly OpeningBalanceLineInput[]
  actorId: string
}

@Injectable()
export class PostOpeningBalanceUseCase {
  private readonly logger = new Logger(PostOpeningBalanceUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly accounts: IAccountRepository,
    private readonly funds: IFundRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: PostOpeningBalanceInput): Promise<JournalEntryRecord> {
    const description = input.description.trim()
    if (description.length === 0) {
      throw new BadRequestException('Journal description is required')
    }
    if (input.lines.length === 0) {
      throw new BadRequestException(
        'Opening balance must contain at least 1 line',
      )
    }

    const normalizedLines: NormalizedOpeningLine[] = input.lines.map(
      (line) => ({
        accountId: line.accountId,
        fundId: line.fundId ?? null,
        debitCents: line.debitCents,
        creditCents: line.creditCents,
        memo: line.memo?.trim() || null,
      }),
    )
    validateOpeningBalanceLineAmounts(normalizedLines)

    const posted = await this.ledger.withTransaction(async (tx) => {
      const accountIds = [
        ...new Set(normalizedLines.map((line) => line.accountId)),
      ]
      const fundIds = [
        ...new Set(
          normalizedLines
            .map((line) => line.fundId)
            .filter((id): id is string => id !== null),
        ),
      ]

      const [loadedAccounts, loadedFunds] = await Promise.all([
        this.accounts.findByIds(accountIds, tx),
        fundIds.length > 0
          ? this.funds.findByIds(fundIds, tx)
          : Promise.resolve<Fund[]>([]),
      ])

      const accountsById = new Map(loadedAccounts.map((acc) => [acc.id, acc]))
      const fundsById = new Map(loadedFunds.map((fund) => [fund.id, fund]))

      validateOpeningBalanceReferences(normalizedLines, accountsById, fundsById)

      const buckets = computeOpeningBalanceBuckets(normalizedLines, fundsById)
      const needsUnrestricted = buckets.some(
        (bucket) => bucket.restriction === 'UNRESTRICTED',
      )
      const needsRestricted = buckets.some(
        (bucket) => bucket.restriction === 'RESTRICTED',
      )

      const [unrestrictedAccount, restrictedAccount] = await Promise.all([
        needsUnrestricted ? this.accounts.findByCode('3101', tx) : null,
        needsRestricted ? this.accounts.findByCode('3201', tx) : null,
      ])

      const offsetLines = buildOpeningBalanceOffsetLines(
        buckets,
        unrestrictedAccount?.id ?? null,
        restrictedAccount?.id ?? null,
      )

      return this.ledger.postJournal({
        entryDate: input.entryDate,
        description,
        sourceType: 'OPENING_BALANCE',
        docPrefix: 'JU',
        createdBy: input.actorId,
        lines: [...normalizedLines, ...offsetLines],
        checkBalances: true,
        tx,
      })
    })

    await safeWriteJournalAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-journals.post-opening-balance',
      resource: 'finance-journals',
      resourceId: posted.id,
      metadata: {
        entryNumber: posted.entryNumber,
        sourceType: posted.sourceType,
        entryDate: formatWibDate(posted.entryDate),
      },
    })

    return posted
  }
}
