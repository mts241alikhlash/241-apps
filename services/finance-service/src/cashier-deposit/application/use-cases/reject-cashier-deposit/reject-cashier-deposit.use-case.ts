import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'

export interface RejectCashierDepositInput {
  id: string
  rejectionReason: string
  actorId: string
}

@Injectable()
export class RejectCashierDepositUseCase {
  private readonly logger = new Logger(RejectCashierDepositUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly deposits: ICashierDepositRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: RejectCashierDepositInput,
  ): Promise<CashierDepositRecord> {
    const rejectionReason = input.rejectionReason.trim()
    if (rejectionReason.length === 0) {
      throw new BadRequestException('Alasan penolakan setoran wajib diisi')
    }

    const rejected = await this.ledger.withTransaction(async (tx) => {
      const locked = await this.deposits.findByIdForUpdate(input.id, tx)
      if (!locked) {
        throw new NotFoundException('Setoran kasir tidak ditemukan')
      }
      if (locked.status !== 'SUBMITTED') {
        throw new ConflictException(
          'Hanya setoran berstatus SUBMITTED yang dapat ditolak bendahara',
        )
      }

      return this.deposits.markRejected(
        {
          id: locked.id,
          receivedBy: input.actorId,
          receivedAt: new Date(),
          rejectionReason,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-deposits.reject',
      resource: 'finance-deposits',
      resourceId: rejected.id,
      metadata: {
        depositNumber: rejected.depositNumber,
        rejectionReason,
      },
    })

    return rejected
  }
}
