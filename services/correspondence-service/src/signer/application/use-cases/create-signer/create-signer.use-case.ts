import { Injectable, Logger } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import {
  assertDefaultRequiresActive,
  type CorrespondenceSignerRecord,
} from '../../../domain/entities/correspondence-signer.entity.js'
import { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'

export interface CreateSignerInput {
  actorId: string
  employeeId?: string | null
  userId?: string | null
  name: string
  title: string
  nip?: string | null
  isDefault?: boolean
  isActive?: boolean
}

@Injectable()
export class CreateSignerUseCase {
  private readonly logger = new Logger(CreateSignerUseCase.name)

  constructor(
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: CreateSignerInput): Promise<CorrespondenceSignerRecord> {
    const name = requireNonBlankText(input.name, 'Nama penandatangan')
    const title = requireNonBlankText(input.title, 'Jabatan penandatangan')
    const isDefault = input.isDefault ?? false
    const isActive = input.isActive ?? true

    assertDefaultRequiresActive(isDefault, isActive)

    const created = await this.signers.create({
      employeeId: input.employeeId ?? null,
      userId: input.userId ?? null,
      name,
      title,
      nip: normalizeNullableText(input.nip) ?? null,
      isDefault,
      isActive,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-signers.create',
      resource: 'correspondence_signer',
      resourceId: created.id,
      metadata: {
        name: created.name,
        title: created.title,
        isDefault: created.isDefault,
        isActive: created.isActive,
      },
    })

    return created
  }
}
