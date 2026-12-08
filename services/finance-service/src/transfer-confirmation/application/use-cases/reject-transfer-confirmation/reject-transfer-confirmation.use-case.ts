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
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'

export interface RejectTransferConfirmationInput {
  id: string
  rejectionReason: string
  actorId: string
}

@Injectable()
export class RejectTransferConfirmationUseCase {
  private readonly logger = new Logger(RejectTransferConfirmationUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly confirmations: ITransferConfirmationRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: RejectTransferConfirmationInput,
  ): Promise<TransferConfirmationRecord> {
    const rejectionReason = input.rejectionReason.trim()
    if (rejectionReason.length === 0) {
      throw new BadRequestException('Alasan penolakan wajib diisi')
    }

    const rejected = await this.ledger.withTransaction(async (tx) => {
      const locked = await this.confirmations.findByIdForUpdate(input.id, tx)
      if (!locked) {
        throw new NotFoundException('Konfirmasi transfer tidak ditemukan')
      }
      if (locked.status !== 'PENDING') {
        throw new ConflictException(
          'Konfirmasi transfer sudah diverifikasi sebelumnya',
        )
      }

      return this.confirmations.markRejected(
        {
          id: locked.id,
          rejectionReason,
          reviewedBy: input.actorId,
          reviewedAt: new Date(),
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transfer-confirmations.reject',
      resource: 'finance-transfer-confirmations',
      resourceId: rejected.id,
      metadata: {
        confirmationNumber: rejected.confirmationNumber,
        rejectionReason,
      },
    })

    return rejected
  }
}
