import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  ILedgerPort,
  type LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { PaymentMethod } from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import {
  assertValidAllocationInputs,
  buildBillPaymentJournalLines,
  type PaymentAllocationInput,
  validateCreatePayment,
} from '../../../domain/policies/payment.policy.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

export interface CreatePaymentInput {
  payerUserId: string
  paymentDate: Date
  cashAccountId: string
  paymentMethod: PaymentMethod
  allocations: readonly PaymentAllocationInput[]
  proofFileId?: string | null
  note?: string | null
  actorId: string
}

@Injectable()
export class CreatePaymentUseCase {
  private readonly logger = new Logger(CreatePaymentUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly payments: IPaymentRepository,
    private readonly bills: IBillRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: CreatePaymentInput): Promise<StudentPaymentRecord> {
    assertValidAllocationInputs(input.allocations)

    const created = await this.ledger.withTransaction((tx) =>
      this.executeInTransaction(input, tx),
    )

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-payments.create',
      resource: 'finance-payments',
      resourceId: created.id,
      metadata: {
        receiptNumber: created.receiptNumber,
        payerUserId: created.payerUserId,
        paymentDate: formatWibDate(created.paymentDate),
        paymentMethod: created.paymentMethod,
        totalAmount: centsToNumber(created.totalAmountCents),
        journalEntryId: created.journalEntryId,
      },
    })

    return created
  }

  async executeInTransaction(
    input: CreatePaymentInput,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord> {
    assertValidAllocationInputs(input.allocations)
    const note = input.note?.trim() || null
    const sortedBillIds = [
      ...new Set(input.allocations.map((alloc) => alloc.billId)),
    ].sort()

    const lockedBills = await this.bills.findByIdsForUpdate(sortedBillIds, tx)
    const cashAccount = await this.cashAccounts.findById(
      input.cashAccountId,
      tx,
    )
    const billsById = new Map(lockedBills.map((bill) => [bill.id, bill]))

    const validated = validateCreatePayment({
      payerUserId: input.payerUserId,
      cashAccount,
      allocations: input.allocations,
      billsById,
    })

    const paymentId = randomUUID()
    const journal = await this.ledger.postJournal({
      entryDate: input.paymentDate,
      docPrefix: 'KWT',
      description: `Pembayaran tagihan (${validated.payerNameSnapshot})`,
      sourceType: 'BILL_PAYMENT',
      sourceId: paymentId,
      createdBy: input.actorId,
      checkBalances: false,
      tx,
      lines: buildBillPaymentJournalLines({
        cashCoaAccountId: validated.cashAccount.coaAccountId,
        allocations: validated.resolvedAllocations,
      }),
    })

    await this.bills.applyPaidAmounts(validated.billUpdates, tx)

    return this.payments.create(
      {
        id: paymentId,
        receiptNumber: journal.entryNumber,
        paymentDate: input.paymentDate,
        payerUserId: input.payerUserId,
        cashAccountId: validated.cashAccount.id,
        paymentMethod: input.paymentMethod,
        totalAmountCents: validated.totalAmountCents,
        proofFileId: input.proofFileId ?? null,
        note,
        receivedBy: input.actorId,
        journalEntryId: journal.id,
        allocations: validated.resolvedAllocations.map((alloc) => ({
          id: randomUUID(),
          billId: alloc.bill.id,
          billItemId: alloc.item.id,
          amountCents: alloc.amountCents,
        })),
      },
      tx,
    )
  }
}
