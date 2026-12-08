import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  centsToNumber,
  sumCents,
} from '../../../../shared/domain/money.policy.js'
import type {
  CashierDepositRecord,
  CashierDepositSourceRef,
} from '../../../domain/entities/cashier-deposit.entity.js'
import {
  normalizeDepositItems,
  validateDepositCandidateSources,
} from '../../../domain/policies/cashier-deposit.policy.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'

export interface CreateCashierDepositInput {
  depositDate: Date
  items: readonly CashierDepositSourceRef[]
  note?: string | null
  actorId: string
}

@Injectable()
export class CreateCashierDepositUseCase {
  private readonly logger = new Logger(CreateCashierDepositUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly deposits: ICashierDepositRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: CreateCashierDepositInput,
  ): Promise<CashierDepositRecord> {
    const items = normalizeDepositItems(input.items)
    const note = input.note?.trim() || null

    const created = await this.ledger.withTransaction(async (tx) => {
      const candidates = await this.deposits.lockCandidateSources(items, tx)
      const resolved = validateDepositCandidateSources(items, candidates)
      const depositNumber = await this.ledger.nextDocumentNumber(
        tx,
        'STR',
        input.depositDate,
      )
      const totalAmountCents = sumCents(
        resolved.map((candidate) => candidate.amountCents),
      )

      return this.deposits.createDraft(
        {
          id: randomUUID(),
          depositNumber,
          depositDate: input.depositDate,
          submittedBy: input.actorId,
          totalAmountCents,
          note,
          items: resolved.map((candidate) => ({
            id: randomUUID(),
            sourceType: candidate.sourceType,
            sourceId: candidate.sourceId,
            amountCents: candidate.amountCents,
          })),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-deposits.create',
      resource: 'finance-deposits',
      resourceId: created.id,
      metadata: {
        depositNumber: created.depositNumber,
        depositDate: formatWibDate(created.depositDate),
        totalAmount: centsToNumber(created.totalAmountCents),
        itemCount: created.items.length,
      },
    })

    return created
  }
}
