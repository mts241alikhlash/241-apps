import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import { assertRejectableStatus } from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface RejectCashTransactionInput {
  id: string
  rejectionReason: string
  actorId: string
}

@Injectable()
export class RejectCashTransactionUseCase {
  private readonly logger = new Logger(RejectCashTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: RejectCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    const rejectionReason = input.rejectionReason.trim()
    if (rejectionReason.length === 0) {
      throw new BadRequestException('Rejection reason is required')
    }

    const rejected = await this.ledger.withTransaction(async (tx) => {
      const existing = await this.transactions.findByIdForUpdate(input.id, tx)
      if (!existing) {
        throw new NotFoundException('Cash transaction not found')
      }
      assertRejectableStatus(existing.status)

      return this.transactions.reject({ id: existing.id, rejectionReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transactions.reject',
      resource: 'finance-transactions',
      resourceId: rejected.id,
      metadata: {
        documentNumber: rejected.documentNumber,
        rejectionReason,
      },
    })

    return rejected
  }
}
