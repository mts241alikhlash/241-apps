import { Injectable, Logger, NotFoundException } from '@nestjs/common'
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
import {
  ICorrespondenceSignerRepository,
  type UpdateCorrespondenceSignerRepoInput,
} from '../../../domain/repositories/correspondence-signer.repository.js'

export interface UpdateSignerInput {
  id: string
  actorId: string
  employeeId?: string | null
  userId?: string | null
  name?: string
  title?: string
  nip?: string | null
  isDefault?: boolean
  isActive?: boolean
}

@Injectable()
export class UpdateSignerUseCase {
  private readonly logger = new Logger(UpdateSignerUseCase.name)

  constructor(
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: UpdateSignerInput): Promise<CorrespondenceSignerRecord> {
    const existing = await this.signers.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Penandatangan tidak ditemukan')
    }

    const nextIsActive = input.isActive ?? existing.isActive
    const nextIsDefault =
      input.isActive === false &&
      existing.isDefault &&
      input.isDefault === undefined
        ? false
        : input.isDefault

    assertDefaultRequiresActive(
      nextIsDefault ?? existing.isDefault,
      nextIsActive,
    )

    const repoInput: UpdateCorrespondenceSignerRepoInput = {
      ...(input.employeeId !== undefined && { employeeId: input.employeeId }),
      ...(input.userId !== undefined && { userId: input.userId }),
      ...(input.name !== undefined && {
        name: requireNonBlankText(input.name, 'Nama penandatangan'),
      }),
      ...(input.title !== undefined && {
        title: requireNonBlankText(input.title, 'Jabatan penandatangan'),
      }),
      ...(input.nip !== undefined && {
        nip: normalizeNullableText(input.nip),
      }),
      ...(nextIsDefault !== undefined && { isDefault: nextIsDefault }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    }

    const updated = await this.signers.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-signers.update',
      resource: 'correspondence_signer',
      resourceId: updated.id,
      metadata: {
        name: updated.name,
        title: updated.title,
        isDefault: updated.isDefault,
        isActive: updated.isActive,
      },
    })

    return updated
  }
}
