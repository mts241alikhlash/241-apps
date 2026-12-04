import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import { IAdmissionLookupPort } from '../../../../platform/admission-lookup/admission-lookup.port.js'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { DiscountType } from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'
import { assertValidConcessionRule } from '../../../domain/policies/concession.policy.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface CreateConcessionInput {
  userId: string
  feeTypeId: string
  discountType: DiscountType
  discountValueCents: bigint
  effectiveFrom: Date
  effectiveTo?: Date | null
  reason: string
  isActive?: boolean
  actorId: string
}

@Injectable()
export class CreateConcessionUseCase {
  private readonly logger = new Logger(CreateConcessionUseCase.name)

  constructor(
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly studentLookup: IStudentLookupPort,
    private readonly admissionLookup: IAdmissionLookupPort,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: CreateConcessionInput,
  ): Promise<StudentFeeConcessionRecord> {
    const reason = input.reason.trim()
    if (!reason) {
      throw new BadRequestException('Concession reason is required')
    }

    const effectiveTo = input.effectiveTo ?? null
    assertValidConcessionRule({
      discountType: input.discountType,
      discountValueCents: input.discountValueCents,
      effectiveFrom: input.effectiveFrom,
      effectiveTo,
    })

    const [feeType, studentId] = await Promise.all([
      this.feeConfigs.findFeeTypeById(input.feeTypeId),
      this.studentLookup.findStudentIdByUserId(input.userId),
    ])

    if (!feeType) {
      throw new NotFoundException('Fee type not found')
    }
    if (!feeType.isActive) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        `Fee type ${feeType.code} is inactive`,
      )
    }
    if (!studentId) {
      const applications = await this.admissionLookup.findByUserIds([
        input.userId,
      ])
      if (applications.length === 0) {
        throw new NotFoundException('Student or admission applicant not found')
      }
    }

    const created = await this.feeConfigs.createConcession({
      userId: input.userId,
      feeTypeId: input.feeTypeId,
      discountType: input.discountType,
      discountValueCents: input.discountValueCents,
      effectiveFrom: input.effectiveFrom,
      effectiveTo,
      reason,
      isActive: input.isActive ?? true,
      approvedBy: input.actorId,
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-fee-configs.create-concession',
      resource: 'finance-fee-configs',
      resourceId: created.id,
      metadata: {
        studentUserId: created.userId,
        feeTypeId: created.feeTypeId,
        discountType: created.discountType,
        discountValue: centsToNumber(created.discountValueCents),
        effectiveFrom: formatWibDate(created.effectiveFrom),
        effectiveTo: created.effectiveTo
          ? formatWibDate(created.effectiveTo)
          : null,
        isActive: created.isActive,
      },
    })

    return created
  }
}
