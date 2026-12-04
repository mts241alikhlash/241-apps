import { BadRequestException, Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import {
  assertValidPeriod,
  type FiscalPeriod,
} from '../../../domain/entities/fiscal-period.entity.js'
import { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'

export interface ReopenFiscalPeriodInput {
  year: number
  month: number
  reopenReason: string
  actorId: string
}

@Injectable()
export class ReopenFiscalPeriodUseCase {
  private readonly logger = new Logger(ReopenFiscalPeriodUseCase.name)

  constructor(
    private readonly repo: IFiscalPeriodRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: ReopenFiscalPeriodInput): Promise<FiscalPeriod> {
    assertValidPeriod(input.year, input.month)
    const reopenReason = input.reopenReason.trim()
    if (reopenReason.length === 0) {
      throw new BadRequestException('Reopen reason is required')
    }

    const reopened = await this.repo.reopen({
      year: input.year,
      month: input.month,
      reopenReason,
      actorId: input.actorId,
    })

    try {
      await this.auditLog.create({
        userId: input.actorId,
        action: 'finance-periods.reopen',
        resource: 'finance-periods',
        resourceId: reopened.id,
        metadata: {
          year: reopened.year,
          month: reopened.month,
          reopenReason,
        },
      })
    } catch (error: unknown) {
      this.logger.error(
        `Audit write failed for finance-periods.reopen on ${reopened.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }

    return reopened
  }
}
