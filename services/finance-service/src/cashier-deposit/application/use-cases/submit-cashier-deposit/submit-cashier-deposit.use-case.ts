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

export interface SubmitCashierDepositInput {
  id: string
  actorId: string
}

@Injectable()
export class SubmitCashierDepositUseCase {
  private readonly logger = new Logger(SubmitCashierDepositUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly deposits: ICashierDepositRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: SubmitCashierDepositInput,
  ): Promise<CashierDepositRecord> {
    const submitted = await this.ledger.withTransaction(async (tx) => {
      const locked = await this.deposits.findByIdForUpdate(input.id, tx)
      if (!locked) {
        throw new NotFoundException('Setoran kasir tidak ditemukan')
      }
      if (locked.status !== 'DRAFT') {
        throw new ConflictException(
          'Hanya setoran berstatus DRAFT yang dapat diajukan ke bendahara',
        )
      }
      if (locked.items.length === 0) {
        throw new ConflictException(
          'Setoran tidak memiliki dokumen penerimaan tunai',
        )
      }

      const refs = locked.items.map((item) => ({
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      }))
      const candidates = await this.deposits.lockCandidateSources(refs, tx)
      validateDepositCandidateSources(refs, candidates, locked.id)

      return this.deposits.markSubmitted(
        {
          id: locked.id,
          submittedBy: input.actorId,
          submittedAt: new Date(),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-deposits.submit',
      resource: 'finance-deposits',
      resourceId: submitted.id,
      metadata: {
        depositNumber: submitted.depositNumber,
        totalAmount: centsToNumber(submitted.totalAmountCents),
      },
    })

    return submitted
  }
}
