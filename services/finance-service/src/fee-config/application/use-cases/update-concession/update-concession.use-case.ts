import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { DiscountType } from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'
import { assertValidConcessionRule } from '../../../domain/policies/concession.policy.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface UpdateConcessionInput {
  discountType?: DiscountType
  discountValueCents?: bigint
  effectiveFrom?: Date
  effectiveTo?: Date | null
  reason?: string
  isActive?: boolean
  actorId: string
}

@Injectable()
export class UpdateConcessionUseCase {
  private readonly logger = new Logger(UpdateConcessionUseCase.name)

  constructor(
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    id: string,
    input: UpdateConcessionInput,
  ): Promise<StudentFeeConcessionRecord> {
    const existing = await this.feeConfigs.findConcessionById(id)
    if (!existing) {
      throw new NotFoundException('Student fee concession not found')
    }

    const reason = input.reason?.trim()
    if (reason?.length === 0) {
      throw new BadRequestException('Concession reason cannot be empty')
    }

    const effectiveFrom = input.effectiveFrom ?? existing.effectiveFrom
    const effectiveTo =
      input.effectiveTo !== undefined ? input.effectiveTo : existing.effectiveTo

    assertValidConcessionRule({
      discountType: input.discountType ?? existing.discountType,
      discountValueCents:
        input.discountValueCents ?? existing.discountValueCents,
      effectiveFrom,
      effectiveTo,
    })

    const updated = await this.feeConfigs.updateConcession(id, {
      discountType: input.discountType,
      discountValueCents: input.discountValueCents,
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo,
      reason,
      isActive: input.isActive,
      approvedBy: input.actorId,
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-fee-configs.update-concession',
      resource: 'finance-fee-configs',
      resourceId: updated.id,
      metadata: {
        studentUserId: updated.userId,
        feeTypeId: updated.feeTypeId,
        discountType: updated.discountType,
        discountValue: centsToNumber(updated.discountValueCents),
        effectiveFrom: formatWibDate(updated.effectiveFrom),
        effectiveTo: updated.effectiveTo
          ? formatWibDate(updated.effectiveTo)
          : null,
        isActive: updated.isActive,
      },
    })

    return updated
  }
}
