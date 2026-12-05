import { Injectable } from '@nestjs/common'
import {
  type AdmissionPaymentStatusFilter,
  IAdmissionPaymentsPort,
} from '../../../../platform/admission-payments/admission-payments.port.js'
import type { AdmissionPaymentQueueItem } from '../../../domain/entities/integration.entity.js'
import {
  admissionSourceRef,
  buildAdmissionPaymentQueue,
} from '../../../domain/policies/admission-integration.policy.js'
import { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'

const QUEUE_STATUSES: readonly AdmissionPaymentStatusFilter[] = [
  'VERIFIED',
  'PENDING',
  'REJECTED',
]
const DEFAULT_ADMISSION_QUEUE_LIMIT = 200

export interface ListAdmissionPaymentsInput {
  limit?: number
}

@Injectable()
export class ListAdmissionPaymentsUseCase {
  constructor(
    private readonly admissionPayments: IAdmissionPaymentsPort,
    private readonly integrationJournals: IIntegrationJournalRepository,
  ) {}

  async execute(
    input?: ListAdmissionPaymentsInput,
  ): Promise<AdmissionPaymentQueueItem[]> {
    const payments = await this.admissionPayments.listPayments({
      statuses: QUEUE_STATUSES,
      limit: input?.limit ?? DEFAULT_ADMISSION_QUEUE_LIMIT,
    })

    const sourceRefs = payments
      .filter((payment) => payment.amount > 0)
      .map((payment) => admissionSourceRef(payment.paymentId))

    const postedEntries = await this.integrationJournals.findPostedBySourceRefs(
      'ADMISSION_IMPORT',
      sourceRefs,
    )
    const postedBySourceRef = new Map(
      postedEntries.map((entry) => [entry.sourceRef, entry]),
    )

    return buildAdmissionPaymentQueue(payments, postedBySourceRef)
  }
}
