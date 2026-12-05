import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import {
  assertActiveCashAccount,
  assertOperationalFundsForTransfer,
  buildFundTransferJournalLines,
  validateTransferBasics,
} from '../../../domain/policies/transfer.policy.js'
import { IFundTransferRepository } from '../../../domain/repositories/fund-transfer.repository.js'

export interface CreateFundTransferInput {
  transferDate: Date
  cashAccountId: string
  fromFundId: string
  toFundId: string
  amountCents: bigint
  description: string
  actorId: string
}

@Injectable()
export class CreateFundTransferUseCase {
  private readonly logger = new Logger(CreateFundTransferUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly fundTransfers: IFundTransferRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly accounts: IAccountRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: CreateFundTransferInput): Promise<FundTransferRecord> {
    const description = validateTransferBasics({
      leftId: input.fromFundId,
      rightId: input.toFundId,
      sameIdMessage: 'Source and destination funds must differ',
      amountCents: input.amountCents,
      description: input.description,
    })

    const created = await this.ledger.withTransaction(async (tx) => {
      const [cashAccountRaw, fromFundRaw, toFundRaw] = await Promise.all([
        this.cashAccounts.findById(input.cashAccountId, tx),
        this.funds.findById(input.fromFundId, tx),
        this.funds.findById(input.toFundId, tx),
      ])

      const cashAccount = assertActiveCashAccount(
        cashAccountRaw,
        'Cash account',
      )
      const { fromFund, toFund } = assertOperationalFundsForTransfer(
        fromFundRaw,
        toFundRaw,
      )

      const crossRestriction = fromFund.restriction !== toFund.restriction
      const [unrestrictedAccount, restrictedAccount] = crossRestriction
        ? await Promise.all([
            this.accounts.findByCode('3101', tx),
            this.accounts.findByCode('3201', tx),
          ])
        : [null, null]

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
        sourceType: 'FUND_TRANSFER',
        sourceId: transferId,
        createdBy: input.actorId,
        checkBalances: true,
        tx,
        lines: buildFundTransferJournalLines({
          cashCoaId: cashAccount.coaAccountId,
          fromFund,
          toFund,
          amountCents: input.amountCents,
          description,
          unrestrictedAccount,
          restrictedAccount,
        }),
      })

      return this.fundTransfers.create(
        {
          id: transferId,
          documentNumber,
          transferDate: input.transferDate,
          cashAccountId: cashAccount.id,
          fromFundId: fromFund.id,
          toFundId: toFund.id,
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
      action: 'finance-fund-transfers.manage',
      resource: 'finance-fund-transfers',
      resourceId: created.id,
      metadata: {
        documentNumber: created.documentNumber,
        transferDate: formatWibDate(created.transferDate),
        fromFundId: created.fromFundId,
        toFundId: created.toFundId,
      },
    })

    return created
  }
}
