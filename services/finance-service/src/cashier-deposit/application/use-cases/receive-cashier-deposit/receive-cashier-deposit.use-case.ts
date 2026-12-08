import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import { validateDepositCandidateSources } from '../../../domain/policies/cashier-deposit.policy.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'

export interface ReceiveCashierDepositInput {
  id: string
  actorId: string
}

@Injectable()
export class ReceiveCashierDepositUseCase {
  private readonly logger = new Logger(ReceiveCashierDepositUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly deposits: ICashierDepositRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: ReceiveCashierDepositInput,
  ): Promise<CashierDepositRecord> {
    const received = await this.ledger.withTransaction(async (tx) => {
      const locked = await this.deposits.findByIdForUpdate(input.id, tx)
      if (!locked) {
        throw new NotFoundException('Setoran kasir tidak ditemukan')
      }
      if (locked.status !== 'SUBMITTED') {
        throw new ConflictException(
          'Hanya setoran berstatus SUBMITTED yang dapat diterima bendahara',
        )
      }

      const refs = locked.items.map((item) => ({
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      }))
      const candidates = await this.deposits.lockCandidateSources(refs, tx)
      validateDepositCandidateSources(refs, candidates, locked.id)

      return this.deposits.markReceived(
        {
          id: locked.id,
          receivedBy: input.actorId,
          receivedAt: new Date(),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-deposits.receive',
      resource: 'finance-deposits',
      resourceId: received.id,
      metadata: {
        depositNumber: received.depositNumber,
        totalAmount: centsToNumber(received.totalAmountCents),
      },
    })

    return received
  }
}
