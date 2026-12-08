import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { CreatePaymentUseCase } from '../../../../payment/application/use-cases/create-payment/create-payment.use-case.js'
import type { PaymentAllocationInput } from '../../../../payment/domain/policies/payment.policy.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'

export interface ApproveTransferConfirmationInput {
  id: string
  cashAccountId?: string
  paymentDate?: Date
  allocations?: readonly PaymentAllocationInput[]
  note?: string | null
  actorId: string
}

@Injectable()
export class ApproveTransferConfirmationUseCase {
  private readonly logger = new Logger(ApproveTransferConfirmationUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly confirmations: ITransferConfirmationRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly createPayment: CreatePaymentUseCase,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: ApproveTransferConfirmationInput,
  ): Promise<TransferConfirmationRecord> {
    const { approved, postedAmountCents } = await this.ledger.withTransaction(
      async (tx) => {
        const locked = await this.confirmations.findByIdForUpdate(input.id, tx)
        if (!locked) {
          throw new NotFoundException('Konfirmasi transfer tidak ditemukan')
        }
        if (locked.status !== 'PENDING') {
          throw new ConflictException(
            'Konfirmasi transfer sudah diverifikasi sebelumnya',
          )
        }

        const resolvedCashAccountId =
          input.cashAccountId ?? locked.targetCashAccountId
        const cashAccount = await this.cashAccounts.findById(
          resolvedCashAccountId,
          tx,
        )
        if (!cashAccount?.isActive) {
          throw new NotFoundException('Rekening bank penerima tidak ditemukan')
        }
        if (cashAccount.type !== 'BANK') {
          throw new BadRequestException(
            'Konfirmasi transfer hanya dapat diposting ke rekening bank',
          )
        }

        const allocations =
          input.allocations && input.allocations.length > 0
            ? input.allocations
            : locked.items.map((item) => ({
                billId: item.billId,
                billItemId: item.billItemId,
                amountCents: item.amountCents,
              }))

        const payment = await this.createPayment.executeInTransaction(
          {
            payerUserId: locked.payerUserId,
            paymentDate: input.paymentDate ?? locked.transferDate,
            cashAccountId: cashAccount.id,
            paymentMethod: 'TRANSFER',
            allocations,
            proofFileId: locked.proofFileId,
            note: input.note !== undefined ? input.note : locked.note,
            actorId: input.actorId,
          },
          tx,
        )

        const updated = await this.confirmations.markApproved(
          {
            id: locked.id,
            studentPaymentId: payment.id,
            reviewedBy: input.actorId,
            reviewedAt: new Date(),
          },
          tx,
        )
        return {
          approved: updated,
          postedAmountCents: payment.totalAmountCents,
        }
      },
    )

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transfer-confirmations.approve',
      resource: 'finance-transfer-confirmations',
      resourceId: approved.id,
      metadata: {
        confirmationNumber: approved.confirmationNumber,
        studentPaymentId: approved.studentPaymentId,
        studentPaymentReceiptNumber: approved.studentPaymentReceiptNumber,
        transferDate: formatWibDate(approved.transferDate),
        claimedAmount: centsToNumber(approved.amountCents),
        postedAmount: centsToNumber(postedAmountCents),
      },
    })

    return approved
  }
}
