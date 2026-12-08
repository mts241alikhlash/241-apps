import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import {
  assertPaymentVoidable,
  buildVoidPaymentBillUpdates,
} from '../../../domain/policies/payment.policy.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

export interface VoidPaymentInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidPaymentUseCase {
  private readonly logger = new Logger(VoidPaymentUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly payments: IPaymentRepository,
    private readonly bills: IBillRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: VoidPaymentInput): Promise<StudentPaymentRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const payment = await this.payments.findByIdForUpdate(input.id, tx)
      if (!payment) {
        throw new NotFoundException('Payment not found')
      }
      assertPaymentVoidable(payment)

      const activeDeposit = await this.payments.findActiveDepositForPayment(
        payment.id,
        tx,
      )
      if (
        activeDeposit &&
        (activeDeposit.status === 'SUBMITTED' ||
          activeDeposit.status === 'RECEIVED')
      ) {
        throw new ConflictException(
          `Pembayaran sudah masuk setoran ${activeDeposit.depositNumber} (${activeDeposit.status}) dan tidak dapat dibatalkan`,
        )
      }

      const sortedBillIds = [
        ...new Set(payment.allocations.map((alloc) => alloc.billId)),
      ].sort()
      const lockedBills = await this.bills.findByIdsForUpdate(sortedBillIds, tx)
      const billsById = new Map(lockedBills.map((bill) => [bill.id, bill]))
      const billUpdates = buildVoidPaymentBillUpdates(
        billsById,
        payment.allocations,
      )

      await this.ledger.reverseJournal({
        journalEntryId: payment.journalEntryId,
        reversedBy: input.actorId,
        reversalDate: input.reversalDate,
        description: voidReason,
        checkBalances: true,
        tx,
      })

      await this.bills.applyPaidAmounts(billUpdates, tx)

      return this.payments.markVoided({ id: payment.id, voidReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-payments.void',
      resource: 'finance-payments',
      resourceId: voided.id,
      metadata: {
        receiptNumber: voided.receiptNumber,
        journalEntryId: voided.journalEntryId,
        paymentDate: formatWibDate(voided.paymentDate),
        voidReason,
      },
    })

    return voided
  }
}
