import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import {
  assertActiveCashAccount,
  assertActiveFund,
  buildCashTransferJournalLines,
  validateTransferBasics,
} from '../../../domain/policies/transfer.policy.js'
import { ICashTransferRepository } from '../../../domain/repositories/cash-transfer.repository.js'

export interface CreateCashTransferInput {
  transferDate: Date
  fromCashAccountId: string
  toCashAccountId: string
  fundId: string
  amountCents: bigint
  description: string
  actorId: string
}

@Injectable()
export class CreateCashTransferUseCase {
  private readonly logger = new Logger(CreateCashTransferUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly cashTransfers: ICashTransferRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: CreateCashTransferInput): Promise<CashTransferRecord> {
    const description = validateTransferBasics({
      leftId: input.fromCashAccountId,
      rightId: input.toCashAccountId,
      sameIdMessage: 'Source and destination cash accounts must differ',
      amountCents: input.amountCents,
      description: input.description,
    })

    const created = await this.ledger.withTransaction(async (tx) => {
      const [fromAccountRaw, toAccountRaw, fundRaw] = await Promise.all([
        this.cashAccounts.findById(input.fromCashAccountId, tx),
        this.cashAccounts.findById(input.toCashAccountId, tx),
        this.funds.findById(input.fundId, tx),
      ])

      const fromAccount = assertActiveCashAccount(
        fromAccountRaw,
        'Source cash account',
      )
      const toAccount = assertActiveCashAccount(
        toAccountRaw,
        'Destination cash account',
      )
      const fund = assertActiveFund(fundRaw, 'Fund')

      const transferId = randomUUID()
      const documentNumber = await this.ledger.nextDocumentNumber(
        tx,
        'KT',
        input.transferDate,
      )
      const entry = await this.ledger.postJournal({
        entryDate: input.transferDate,
        entryNumber: documentNumber,
        description,
        sourceType: 'CASH_TRANSFER',
        sourceId: transferId,
        createdBy: input.actorId,
        checkBalances: true,
        tx,
        lines: buildCashTransferJournalLines({
          fromCashCoaId: fromAccount.coaAccountId,
          toCashCoaId: toAccount.coaAccountId,
          fundId: fund.id,
          amountCents: input.amountCents,
          description,
        }),
      })

      const snapshot = await this.ledger.getBalancesSnapshot([], [fund.id], tx)
      const fundBalance = snapshot.fundCashBalances.get(fund.id) ?? 0n
      if (fundBalance < input.amountCents) {
        throw new ApiConflictException(
          'INSUFFICIENT_BALANCE',
          'Insufficient fund cash balance',
        )
      }

      return this.cashTransfers.create(
        {
          id: transferId,
          documentNumber,
          transferDate: input.transferDate,
          fromCashAccountId: fromAccount.id,
          toCashAccountId: toAccount.id,
          fundId: fund.id,
          amountCents: input.amountCents,
          description,
          createdBy: input.actorId,
          journalEntryId: entry.id,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-cash-transfers.create',
      resource: 'finance-cash-transfers',
      resourceId: created.id,
      metadata: {
        documentNumber: created.documentNumber,
        transferDate: formatWibDate(created.transferDate),
        fromCashAccountId: created.fromCashAccountId,
        toCashAccountId: created.toCashAccountId,
        fundId: created.fundId,
      },
    })

    return created
  }
}
