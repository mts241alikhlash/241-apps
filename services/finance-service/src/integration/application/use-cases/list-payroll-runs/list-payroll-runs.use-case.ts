import { Injectable } from '@nestjs/common'
import { IPayrollRunsPort } from '../../../../platform/payroll-runs/payroll-runs.port.js'
import type { PayrollRunQueueItem } from '../../../domain/entities/integration.entity.js'
import {
  buildPayrollRunQueue,
  payrollSourceRef,
} from '../../../domain/policies/payroll-queue.policy.js'
import { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'

export interface ListPayrollRunsInput {
  year?: number
}

@Injectable()
export class ListPayrollRunsUseCase {
  constructor(
    private readonly payrollRuns: IPayrollRunsPort,
    private readonly integrationJournals: IIntegrationJournalRepository,
  ) {}

  async execute(input?: ListPayrollRunsInput): Promise<PayrollRunQueueItem[]> {
    const runs = await this.payrollRuns.listRuns({
      status: 'APPROVED',
      ...(input?.year !== undefined && { year: input.year }),
    })

    const approvedRuns = runs.filter(
      (run) =>
        run.status === 'APPROVED' &&
        (input?.year === undefined || run.year === input.year),
    )

    const postedEntries = await this.integrationJournals.findPostedBySourceRefs(
      'PAYROLL_IMPORT',
      approvedRuns.map((run) => payrollSourceRef(run.id)),
    )
    const postedBySourceRef = new Map(
      postedEntries.map((entry) => [entry.sourceRef, entry]),
    )

    return buildPayrollRunQueue(approvedRuns, postedBySourceRef)
  }
}
