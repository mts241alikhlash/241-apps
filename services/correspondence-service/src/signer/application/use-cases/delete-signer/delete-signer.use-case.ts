import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'

@Injectable()
export class DeleteSignerUseCase {
  private readonly logger = new Logger(DeleteSignerUseCase.name)

  constructor(
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.signers.findById(id)
    if (!existing) {
      throw new NotFoundException('Penandatangan tidak ditemukan')
    }

    await this.signers.softDelete(existing.id)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-signers.delete',
      resource: 'correspondence_signer',
      resourceId: existing.id,
      metadata: {
        name: existing.name,
        title: existing.title,
      },
    })
  }
}
