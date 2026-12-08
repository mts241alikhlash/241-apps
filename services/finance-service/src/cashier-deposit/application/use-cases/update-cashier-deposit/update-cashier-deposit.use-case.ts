import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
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

export interface UpdateCashierDepositInput {
  id: string
  depositDate: Date
  items: readonly CashierDepositSourceRef[]
  note?: string | null
  actorId: string
}

@Injectable()
export class UpdateCashierDepositUseCase {
  private readonly logger = new Logger(UpdateCashierDepositUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly deposits: ICashierDepositRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: UpdateCashierDepositInput,
  ): Promise<CashierDepositRecord> {
    const items = normalizeDepositItems(input.items)
    const note = input.note?.trim() || null

    const updated = await this.ledger.withTransaction(async (tx) => {
      const locked = await this.deposits.findByIdForUpdate(input.id, tx)
      if (!locked) {
        throw new NotFoundException('Setoran kasir tidak ditemukan')
      }
      if (locked.status !== 'DRAFT' && locked.status !== 'REJECTED') {
        throw new ConflictException(
          'Hanya setoran berstatus DRAFT atau REJECTED yang dapat diubah',
        )
      }

      const candidates = await this.deposits.lockCandidateSources(items, tx)
      const resolved = validateDepositCandidateSources(
        items,
        candidates,
        locked.id,
      )
      const totalAmountCents = sumCents(
        resolved.map((candidate) => candidate.amountCents),
      )

      return this.deposits.updateDraft(
        {
          id: locked.id,
          depositDate: input.depositDate,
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
      action: 'finance-deposits.update',
      resource: 'finance-deposits',
      resourceId: updated.id,
      metadata: {
        depositNumber: updated.depositNumber,
        depositDate: formatWibDate(updated.depositDate),
        totalAmount: centsToNumber(updated.totalAmountCents),
        itemCount: updated.items.length,
      },
    })

    return updated
  }
}
