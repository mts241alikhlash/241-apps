import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import {
  ILedgerPort,
  type PostedJournal,
} from '../../../../ledger/domain/ledger.port.js'
import {
  type AdmissionPaymentStatusFilter,
  IAdmissionPaymentsPort,
} from '../../../../platform/admission-payments/admission-payments.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  centsToNumber,
  sumCents,
} from '../../../../shared/domain/money.policy.js'
import type { PostAdmissionPaymentsResult } from '../../../domain/entities/integration.entity.js'
import {
  admissionSourceRef,
  assertUniqueNonEmptyPaymentIds,
  buildAdmissionImportJournalLines,
  validateAdmissionPaymentSelection,
} from '../../../domain/policies/admission-integration.policy.js'
import { IntegrationReferenceService } from '../../services/integration-reference.service.js'

const ADMISSION_FETCH_LIMIT = 1000
const ADMISSION_POSTABLE_STATUSES: readonly AdmissionPaymentStatusFilter[] = [
  'VERIFIED',
  'PENDING',
  'REJECTED',
]

export interface PostAdmissionPaymentsInput {
  paymentIds: readonly string[]
  cashAccountId: string
  transactionDate: Date
  actorId: string
}

@Injectable()
export class PostAdmissionPaymentsUseCase {
  private readonly logger = new Logger(PostAdmissionPaymentsUseCase.name)

  constructor(
    private readonly admissionPayments: IAdmissionPaymentsPort,
    private readonly ledger: ILedgerPort,
    private readonly refs: IntegrationReferenceService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: PostAdmissionPaymentsInput,
  ): Promise<PostAdmissionPaymentsResult> {
    assertUniqueNonEmptyPaymentIds(input.paymentIds)

    const upstreamPayments = await this.admissionPayments.listPayments({
      statuses: ADMISSION_POSTABLE_STATUSES,
      limit: ADMISSION_FETCH_LIMIT,
    })
    const paymentsById = new Map(
      upstreamPayments.map((payment) => [payment.paymentId, payment]),
    )
    const validatedPayments = validateAdmissionPaymentSelection(
      input.paymentIds,
      paymentsById,
    )

    const entries = await this.ledger.withTransaction(async (tx) => {
      const { cashAccount, ppdbFund, ppdbCategory } =
        await this.refs.loadAdmissionImportRefs(input.cashAccountId, tx)

      const posted: PostedJournal[] = []
      for (const { payment, amountCents } of validatedPayments) {
        try {
          const entry = await this.ledger.postJournal({
            entryDate: input.transactionDate,
            docPrefix: 'KM',
            description: `Penerimaan PPDB ${payment.registrationNumber} - ${payment.applicantName}`,
            sourceType: 'ADMISSION_IMPORT',
            sourceId: payment.paymentId,
            sourceRef: admissionSourceRef(payment.paymentId),
            createdBy: input.actorId,
            checkBalances: false,
            tx,
            lines: buildAdmissionImportJournalLines({
              cashCoaAccountId: cashAccount.coaAccountId,
              revenueCoaAccountId: ppdbCategory.coaAccountId,
              ppdbFundId: ppdbFund.id,
              ppdbCategoryId: ppdbCategory.id,
              payment,
              amountCents,
            }),
          })
          posted.push(entry)
        } catch (error: unknown) {
          if (
            error instanceof ApiConflictException &&
            error.code === 'DUPLICATE_SOURCE_REF'
          ) {
            throw new ApiConflictException(
              'ALREADY_IMPORTED',
              `Admission payment ${payment.paymentId} has already been imported`,
            )
          }
          throw error
        }
      }
      return posted
    })

    const totalAmountCents = sumCents(
      validatedPayments.map((item) => item.amountCents),
    )

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-integrations.post',
      resource: 'finance-integrations',
      resourceId: entries[0]?.id,
      metadata: {
        type: 'ADMISSION_IMPORT',
        paymentIds: [...input.paymentIds],
        importedCount: entries.length,
        totalAmount: centsToNumber(totalAmountCents),
        cashAccountId: input.cashAccountId,
        transactionDate: formatWibDate(input.transactionDate),
        journalEntryIds: entries.map((entry) => entry.id),
      },
    })

    return {
      importedCount: entries.length,
      totalAmountCents,
      entries,
    }
  }
}
