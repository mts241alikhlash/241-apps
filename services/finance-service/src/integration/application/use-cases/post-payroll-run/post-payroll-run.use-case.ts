import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../../../core/filters/api-exception.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { IPayrollRunsPort } from '../../../../platform/payroll-runs/payroll-runs.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { PostPayrollRunResult } from '../../../domain/entities/integration.entity.js'
import {
  buildPayrollImportJournalLines,
  PAYROLL_EXPENSE_COA_CODE,
  pickPayrollCategoryIdForFund,
  type PayrollFundAllocationInput,
  validatePayrollAllocationInputs,
  validatePayrollDeltaAndFunds,
  validatePayrollPostTarget,
} from '../../../domain/policies/payroll-integration.policy.js'
import {
  formatPayrollPeriodLabel,
  payrollSourceRef,
} from '../../../domain/policies/payroll-queue.policy.js'
import { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'
import { IntegrationReferenceService } from '../../services/integration-reference.service.js'

export interface PostPayrollRunInput {
  payrollRunId: string
  cashAccountId: string
  transactionDate: Date
  allocations: readonly PayrollFundAllocationInput[]
  recoveryAccountCode?: string
  actorId: string
}

@Injectable()
export class PostPayrollRunUseCase {
  private readonly logger = new Logger(PostPayrollRunUseCase.name)

  constructor(
    private readonly payrollRuns: IPayrollRunsPort,
    private readonly integrationJournals: IIntegrationJournalRepository,
    private readonly ledger: ILedgerPort,
    private readonly refs: IntegrationReferenceService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: PostPayrollRunInput): Promise<PostPayrollRunResult> {
    validatePayrollAllocationInputs(input.allocations)

    const allRuns = await this.payrollRuns.listRuns()
    const { targetRun, samePeriodRuns } = validatePayrollPostTarget(
      allRuns,
      input.payrollRunId,
    )

    const fundIds = input.allocations.map((alloc) => alloc.fundId)
    const samePeriodRefs = samePeriodRuns.map((run) => payrollSourceRef(run.id))

    const posted = await this.ledger.withTransaction(async (tx) => {
      await this.integrationJournals.acquirePayrollPeriodLock(
        targetRun.year,
        targetRun.month,
        tx,
      )

      const [postedEntries, cashAccount, fundsById, categoriesByFund] =
        await Promise.all([
          this.integrationJournals.findPostedBySourceRefs(
            'PAYROLL_IMPORT',
            samePeriodRefs,
            tx,
          ),
          this.refs.findCashAccountById(input.cashAccountId, tx),
          this.refs.findFundsByIds(fundIds, tx),
          this.refs.loadActiveCategoriesByFundIds(fundIds, tx),
        ])

      const validated = validatePayrollDeltaAndFunds({
        targetRun,
        postedEntries,
        allocations: input.allocations,
        cashAccount,
        fundsById,
      })

      const isNegativeRecovery = validated.deltaNetCents < 0n
      if (!isNegativeRecovery && input.recoveryAccountCode !== undefined) {
        throw new ApiBadRequestException(
          'INVALID_PAYROLL_ALLOCATION',
          'recoveryAccountCode is only allowed when payroll deltaNet is negative',
        )
      }
      const contraCode = isNegativeRecovery
        ? input.recoveryAccountCode?.trim() || PAYROLL_EXPENSE_COA_CODE
        : PAYROLL_EXPENSE_COA_CODE
      const contraAccount = await this.refs.loadPayrollContraAccount(
        contraCode,
        isNegativeRecovery,
        tx,
      )

      const allocationsWithCategory = validated.resolvedAllocations.map(
        (alloc) => {
          const categoryId = pickPayrollCategoryIdForFund(
            categoriesByFund.get(alloc.fund.id) ?? [],
            contraAccount,
            alloc.fund.id,
          )
          if (!categoryId) {
            throw new ApiBadRequestException(
              'INVALID_PAYROLL_ALLOCATION',
              `Pos ${alloc.fund.name} belum memiliki kategori aktif untuk akun ${contraAccount.code}`,
            )
          }
          return {
            fund: alloc.fund,
            amountCents: alloc.amountCents,
            categoryId,
          }
        },
      )

      const periodLabel = formatPayrollPeriodLabel(
        targetRun.year,
        targetRun.month,
      )
      const description = isNegativeRecovery
        ? `Penyesuaian turun gaji ${periodLabel} (${targetRun.kind} #${targetRun.sequence})`
        : `Pembayaran gaji ${periodLabel} (${targetRun.kind} #${targetRun.sequence})`

      try {
        const journal = await this.ledger.postJournal({
          entryDate: input.transactionDate,
          docPrefix: isNegativeRecovery ? 'KM' : 'KK',
          description,
          sourceType: 'PAYROLL_IMPORT',
          sourceId: targetRun.id,
          sourceRef: payrollSourceRef(targetRun.id),
          createdBy: input.actorId,
          checkBalances: !isNegativeRecovery,
          tx,
          lines: buildPayrollImportJournalLines({
            run: targetRun,
            deltaNetCents: validated.deltaNetCents,
            cashCoaAccountId: validated.cashAccount.coaAccountId,
            contraAccountId: contraAccount.id,
            allocations: allocationsWithCategory,
          }),
        })

        return {
          postedNetBeforeCents: validated.postedNetBeforeCents,
          deltaNetCents: validated.deltaNetCents,
          postedNetAfterCents:
            validated.postedNetBeforeCents + validated.deltaNetCents,
          contraAccountCode: contraAccount.code,
          isNegativeRecovery,
          journal,
        }
      } catch (error: unknown) {
        if (
          error instanceof ApiConflictException &&
          error.code === 'DUPLICATE_SOURCE_REF'
        ) {
          throw new ApiConflictException(
            'ALREADY_IMPORTED',
            `Payroll run ${targetRun.id} has already been imported`,
          )
        }
        throw error
      }
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-integrations.post',
      resource: 'finance-integrations',
      resourceId: posted.journal.id,
      metadata: {
        type: 'PAYROLL_IMPORT',
        payrollRunId: targetRun.id,
        year: targetRun.year,
        month: targetRun.month,
        kind: targetRun.kind,
        sequence: targetRun.sequence,
        postedNetBefore: centsToNumber(posted.postedNetBeforeCents),
        deltaNet: centsToNumber(posted.deltaNetCents),
        postedNetAfter: centsToNumber(posted.postedNetAfterCents),
        recoveryAccountCode: posted.isNegativeRecovery
          ? posted.contraAccountCode
          : null,
        journalEntryId: posted.journal.id,
        entryNumber: posted.journal.entryNumber,
        transactionDate: formatWibDate(input.transactionDate),
      },
    })

    return {
      payrollRunId: targetRun.id,
      year: targetRun.year,
      month: targetRun.month,
      kind: targetRun.kind,
      sequence: targetRun.sequence,
      postedNetBeforeCents: posted.postedNetBeforeCents,
      deltaNetCents: posted.deltaNetCents,
      postedNetAfterCents: posted.postedNetAfterCents,
      journal: posted.journal,
    }
  }
}
