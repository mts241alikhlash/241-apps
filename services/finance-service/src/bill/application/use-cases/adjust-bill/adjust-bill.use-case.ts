import { randomUUID } from 'node:crypto'
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import {
  formatWibDate,
  toWibDate,
} from '../../../../shared/domain/date.policy.js'
import type { BillAdjustmentKind } from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import {
  assertBillAdjustable,
  buildBillAdjustmentJournalLines,
  computeBillStatus,
} from '../../../domain/policies/bill.policy.js'
import { IBillRepository } from '../../../domain/repositories/bill.repository.js'

export interface AdjustBillInput {
  id: string
  kind: BillAdjustmentKind
  itemId: string
  amountCents: bigint
  reason: string
  adjustmentDate?: Date
  actorId: string
}

@Injectable()
export class AdjustBillUseCase {
  private readonly logger = new Logger(AdjustBillUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly bills: IBillRepository,
    private readonly accounts: IAccountRepository,
    private readonly auditLog: IAuditLogPort,
    private readonly config: ConfigService,
  ) {}

  async execute(input: AdjustBillInput): Promise<StudentBillRecord> {
    const reason = input.reason.trim()
    if (reason.length === 0) {
      throw new BadRequestException('Adjustment reason is required')
    }

    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const adjustmentDate =
      input.adjustmentDate ?? toWibDate(new Date(), timeZone)
    const coaCode = input.kind === 'WAIVER' ? '4901' : '5107'

    const updated = await this.ledger.withTransaction(async (tx) => {
      const bill = await this.bills.findByIdForUpdate(input.id, tx)
      if (!bill) {
        throw new NotFoundException('Bill not found')
      }

      const item = assertBillAdjustable(bill, input.itemId, input.amountCents)
      const adjustmentCoa = await this.accounts.findByCode(coaCode, tx)
      if (!adjustmentCoa) {
        throw new NotFoundException(`System COA account ${coaCode} is missing`)
      }

      const sourceType =
        input.kind === 'WAIVER' ? 'BILL_WAIVER' : 'BILL_WRITEOFF'
      const journal = await this.ledger.postJournal({
        entryDate: adjustmentDate,
        docPrefix: 'JU',
        description: `${input.kind === 'WAIVER' ? 'Potongan' : 'Penghapusan piutang'} ${bill.billNumber}: ${reason}`,
        sourceType,
        sourceId: bill.id,
        createdBy: input.actorId,
        checkBalances: false,
        tx,
        lines: buildBillAdjustmentJournalLines({
          billNumber: bill.billNumber,
          kind: input.kind,
          adjustmentCoaId: adjustmentCoa.id,
          receivableCoaId: item.receivableCoaId,
          fundId: item.fundId,
          categoryId: item.categoryId,
          amountCents: input.amountCents,
          reason,
        }),
      })

      const newBillWaivedAmountCents =
        input.kind === 'WAIVER'
          ? bill.waivedAmountCents + input.amountCents
          : bill.waivedAmountCents
      const newBillWrittenOffAmountCents =
        input.kind === 'WRITEOFF'
          ? bill.writtenOffAmountCents + input.amountCents
          : bill.writtenOffAmountCents
      const newItemWaivedAmountCents =
        input.kind === 'WAIVER'
          ? item.waivedAmountCents + input.amountCents
          : item.waivedAmountCents
      const newItemWrittenOffAmountCents =
        input.kind === 'WRITEOFF'
          ? item.writtenOffAmountCents + input.amountCents
          : item.writtenOffAmountCents

      const newBillStatus = computeBillStatus({
        status: bill.status,
        totalAmountCents: bill.totalAmountCents,
        waivedAmountCents: newBillWaivedAmountCents,
        writtenOffAmountCents: newBillWrittenOffAmountCents,
        paidAmountCents: bill.paidAmountCents,
      })

      return this.bills.applyAdjustment(
        {
          id: randomUUID(),
          billId: bill.id,
          billItemId: item.id,
          kind: input.kind,
          amountCents: input.amountCents,
          reason,
          approvedBy: input.actorId,
          journalEntryId: journal.id,
          newBillWaivedAmountCents,
          newBillWrittenOffAmountCents,
          newBillStatus,
          newItemWaivedAmountCents,
          newItemWrittenOffAmountCents,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-bills.adjust',
      resource: 'finance-bills',
      resourceId: updated.id,
      metadata: {
        billNumber: updated.billNumber,
        kind: input.kind,
        billItemId: input.itemId,
        amount: centsToNumber(input.amountCents),
        adjustmentDate: formatWibDate(adjustmentDate),
        status: updated.status,
        reason,
      },
    })

    return updated
  }
}
