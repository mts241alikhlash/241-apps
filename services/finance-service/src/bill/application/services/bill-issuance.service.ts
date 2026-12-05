import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAccountRepository } from '../../../account/domain/repositories/account.repository.js'
import type { StudentFeeConcessionRecord } from '../../../fee-config/domain/entities/fee-config.entity.js'
import { computeConcessionCents } from '../../../fee-config/domain/policies/concession.policy.js'
import { IFundRepository } from '../../../fund/domain/repositories/fund.repository.js'
import {
  ILedgerPort,
  type LedgerTx,
} from '../../../ledger/domain/ledger.port.js'
import type { PayerKind } from '../../../shared/domain/enums.js'
import { sumCents } from '../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../domain/entities/bill.entity.js'
import {
  buildBillAdjustmentJournalLines,
  buildBillIssueJournalLines,
  computeBillStatus,
  selectActiveConcessionForDate,
} from '../../domain/policies/bill.policy.js'
import {
  type CreateBillInitialAdjustmentRepoInput,
  type CreateBillItemRepoInput,
  IBillRepository,
} from '../../domain/repositories/bill.repository.js'

export interface BillIssuanceItemDraft {
  feeTypeId: string
  fundId: string
  categoryId: string
  receivableCoaId: string
  revenueCoaId: string
  description: string
  amountCents: bigint
}

export interface IssueBillInTxInput {
  payerUserId: string
  payerKind: PayerKind
  payerNameSnapshot: string
  payerCodeSnapshot: string
  admissionApplicationId: string | null
  studentId: string | null
  academicYearId: string
  semesterId: string | null
  periodYear: number | null
  periodMonth: number | null
  issueDate: Date
  dueDate: Date | null
  isOpeningBalance: boolean
  feePackageId: string | null
  maxInstallmentSemesters: number | null
  note: string | null
  actorId: string
  items: readonly BillIssuanceItemDraft[]
  concessions: readonly StudentFeeConcessionRecord[]
}

@Injectable()
export class BillIssuanceService {
  constructor(
    private readonly ledger: ILedgerPort,
    private readonly bills: IBillRepository,
    private readonly accounts: IAccountRepository,
    private readonly funds: IFundRepository,
  ) {}

  async issueInTx(
    tx: LedgerTx,
    input: IssueBillInTxInput,
  ): Promise<StudentBillRecord> {
    if (input.periodYear !== null && input.periodMonth !== null) {
      const sortedFeeTypeIds = [
        ...new Set(input.items.map((item) => item.feeTypeId)),
      ].sort()
      for (const feeTypeId of sortedFeeTypeIds) {
        await this.bills.acquireMonthlyLock(
          {
            payerUserId: input.payerUserId,
            feeTypeId,
            periodYear: input.periodYear,
            periodMonth: input.periodMonth,
          },
          tx,
        )
        const existingPayers = await this.bills.findMonthlyBilledPayerUserIds(
          {
            feeTypeId,
            periodYear: input.periodYear,
            periodMonth: input.periodMonth,
            payerUserIds: [input.payerUserId],
          },
          tx,
        )
        if (existingPayers.has(input.payerUserId)) {
          throw new ConflictException(
            'A bill already exists for this payer, fee type, and period',
          )
        }
      }
    }

    const fundIds = [...new Set(input.items.map((item) => item.fundId))]
    const loadedFunds = await this.funds.findByIds(fundIds, tx)
    const fundsById = new Map(loadedFunds.map((fund) => [fund.id, fund]))

    let unrestrictedId: string | null = null
    let restrictedId: string | null = null
    if (input.isOpeningBalance) {
      const needsUnrestricted = loadedFunds.some(
        (fund) => fund.restriction === 'UNRESTRICTED',
      )
      const needsRestricted = loadedFunds.some(
        (fund) => fund.restriction === 'RESTRICTED',
      )
      const [unrestrictedAccount, restrictedAccount] = await Promise.all([
        needsUnrestricted ? this.accounts.findByCode('3101', tx) : null,
        needsRestricted ? this.accounts.findByCode('3201', tx) : null,
      ])
      unrestrictedId = unrestrictedAccount?.id ?? null
      restrictedId = restrictedAccount?.id ?? null
    }

    const billId = randomUUID()
    const billNumber = await this.ledger.nextDocumentNumber(
      tx,
      'INV',
      input.issueDate,
    )

    const issueEntry = await this.ledger.postJournal({
      entryDate: input.issueDate,
      entryNumber: billNumber,
      description: `${input.isOpeningBalance ? 'Saldo awal tagihan' : 'Penerbitan tagihan'} ${billNumber} (${input.payerNameSnapshot})`,
      sourceType: input.isOpeningBalance ? 'OPENING_BALANCE' : 'BILL_ISSUE',
      sourceId: billId,
      createdBy: input.actorId,
      checkBalances: false,
      tx,
      lines: buildBillIssueJournalLines({
        billNumber,
        payerNameSnapshot: input.payerNameSnapshot,
        isOpeningBalance: input.isOpeningBalance,
        items: input.items,
        fundsById,
        netAssetAccountIds: { unrestrictedId, restrictedId },
      }),
    })

    const itemInputs: CreateBillItemRepoInput[] = []
    const adjustmentInputs: CreateBillInitialAdjustmentRepoInput[] = []
    let waiverCoaId: string | null = null

    for (const draft of input.items) {
      const itemId = randomUUID()
      let waivedCents = 0n

      if (!input.isOpeningBalance) {
        const concession = selectActiveConcessionForDate(
          input.concessions,
          input.payerUserId,
          draft.feeTypeId,
          input.issueDate,
        )
        const computed = computeConcessionCents(draft.amountCents, concession)
        if (concession && computed > 0n) {
          if (!waiverCoaId) {
            const waiverAccount = await this.accounts.findByCode('4901', tx)
            if (!waiverAccount) {
              throw new NotFoundException(
                'System contra-revenue account 4901 is missing',
              )
            }
            waiverCoaId = waiverAccount.id
          }
          const waiverEntry = await this.ledger.postJournal({
            entryDate: input.issueDate,
            docPrefix: 'JU',
            description: `Potongan ${billNumber}: ${concession.reason}`,
            sourceType: 'BILL_WAIVER',
            sourceId: billId,
            createdBy: input.actorId,
            checkBalances: false,
            tx,
            lines: buildBillAdjustmentJournalLines({
              billNumber,
              kind: 'WAIVER',
              adjustmentCoaId: waiverCoaId,
              receivableCoaId: draft.receivableCoaId,
              fundId: draft.fundId,
              categoryId: draft.categoryId,
              amountCents: computed,
              reason: concession.reason,
            }),
          })
          waivedCents = computed
          adjustmentInputs.push({
            id: randomUUID(),
            billItemId: itemId,
            kind: 'WAIVER',
            amountCents: computed,
            reason: concession.reason,
            approvedBy: concession.approvedBy,
            journalEntryId: waiverEntry.id,
          })
        }
      }

      itemInputs.push({
        id: itemId,
        payerUserId: input.payerUserId,
        feeTypeId: draft.feeTypeId,
        fundId: draft.fundId,
        categoryId: draft.categoryId,
        receivableCoaId: draft.receivableCoaId,
        revenueCoaId: draft.revenueCoaId,
        description: draft.description,
        periodYear: input.periodYear,
        periodMonth: input.periodMonth,
        amountCents: draft.amountCents,
        waivedAmountCents: waivedCents,
      })
    }

    const totalAmountCents = sumCents(itemInputs.map((i) => i.amountCents))
    const waivedAmountCents = sumCents(
      itemInputs.map((i) => i.waivedAmountCents),
    )
    const status = computeBillStatus({
      status: 'OPEN',
      totalAmountCents,
      waivedAmountCents,
      writtenOffAmountCents: 0n,
      paidAmountCents: 0n,
    })

    return this.bills.createBill(
      {
        id: billId,
        billNumber,
        payerUserId: input.payerUserId,
        payerKind: input.payerKind,
        payerNameSnapshot: input.payerNameSnapshot.slice(0, 150),
        payerCodeSnapshot: input.payerCodeSnapshot.slice(0, 60),
        admissionApplicationId: input.admissionApplicationId,
        studentId: input.studentId,
        academicYearId: input.academicYearId,
        semesterId: input.semesterId,
        periodYear: input.periodYear,
        periodMonth: input.periodMonth,
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        isOpeningBalance: input.isOpeningBalance,
        feePackageId: input.feePackageId,
        totalAmountCents,
        waivedAmountCents,
        status,
        maxInstallmentSemesters: input.maxInstallmentSemesters,
        note: input.note,
        issueJournalEntryId: issueEntry.id,
        createdBy: input.actorId,
        items: itemInputs,
        adjustments: adjustmentInputs,
      },
      tx,
    )
  }
}
