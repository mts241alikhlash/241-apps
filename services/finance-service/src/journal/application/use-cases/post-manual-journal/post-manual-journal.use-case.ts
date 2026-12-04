import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import {
  ILedgerPort,
  type PostJournalLineInput,
} from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import { safeWriteJournalAudit } from '../../services/journal-audit.helper.js'

export interface ManualJournalLineInput {
  accountId: string
  fundId?: string | null
  categoryId?: string | null
  debitCents: bigint
  creditCents: bigint
  memo?: string | null
}

export interface PostManualJournalInput {
  entryDate: Date
  description: string
  lines: readonly ManualJournalLineInput[]
  actorId: string
}

@Injectable()
export class PostManualJournalUseCase {
  private readonly logger = new Logger(PostManualJournalUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: PostManualJournalInput): Promise<JournalEntryRecord> {
    const description = input.description.trim()
    if (description.length === 0) {
      throw new BadRequestException('Journal description is required')
    }
    if (input.lines.length < 2) {
      throw new ApiBadRequestException(
        'UNBALANCED_JOURNAL',
        'Journal entry must contain at least 2 lines',
      )
    }

    const normalizedLines: PostJournalLineInput[] = input.lines.map((line) => ({
      accountId: line.accountId,
      fundId: line.fundId ?? null,
      categoryId: line.categoryId ?? null,
      debitCents: line.debitCents,
      creditCents: line.creditCents,
      memo: line.memo?.trim() || null,
    }))

    const posted = await this.ledger.withTransaction(async (tx) => {
      const fundIds = [
        ...new Set(
          normalizedLines
            .map((line) => line.fundId)
            .filter((id): id is string => id !== null && id !== undefined),
        ),
      ]
      if (fundIds.length > 0) {
        const loadedFunds = await this.funds.findByIds(fundIds, tx)
        const fundsById = new Map(loadedFunds.map((fund) => [fund.id, fund]))
        for (const fundId of fundIds) {
          const fund = fundsById.get(fundId)
          if (!fund) {
            throw new NotFoundException('Fund not found')
          }
          if (!fund.isActive) {
            throw new BadRequestException(`Fund ${fund.code} is inactive`)
          }
        }
      }

      const categoryIds = [
        ...new Set(
          normalizedLines
            .map((line) => line.categoryId)
            .filter((id): id is string => id !== null && id !== undefined),
        ),
      ]
      if (categoryIds.length > 0) {
        const loadedCategories = await Promise.all(
          categoryIds.map((id) => this.categories.findById(id, tx)),
        )
        const categoriesById = new Map(
          loadedCategories
            .filter((cat): cat is NonNullable<typeof cat> => cat !== null)
            .map((cat) => [cat.id, cat]),
        )
        for (const line of normalizedLines) {
          if (!line.categoryId) continue
          const category = categoriesById.get(line.categoryId)
          if (!category) {
            throw new NotFoundException('Transaction category not found')
          }
          if (!category.isActive) {
            throw new BadRequestException(
              `Transaction category ${category.code} is inactive`,
            )
          }
          if (line.fundId !== category.fundId) {
            throw new BadRequestException(
              'Transaction category does not belong to the specified fund',
            )
          }
        }
      }

      return this.ledger.postJournal({
        entryDate: input.entryDate,
        description,
        sourceType: 'MANUAL_ADJUSTMENT',
        docPrefix: 'JU',
        createdBy: input.actorId,
        lines: normalizedLines,
        checkBalances: true,
        tx,
      })
    })

    await safeWriteJournalAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-journals.post-manual',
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
