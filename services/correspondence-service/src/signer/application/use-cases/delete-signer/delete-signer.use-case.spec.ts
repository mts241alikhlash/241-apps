import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'
import { DeleteSignerUseCase } from './delete-signer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-07T00:00:00.000Z')

function sampleSigner(
  overrides?: Partial<CorrespondenceSignerRecord>,
): CorrespondenceSignerRecord {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    employeeId: null,
    userId: null,
    name: 'H. Ahmad Fauzi, S.Pd.I.',
    title: 'Kepala Madrasah',
    nip: null,
    signatureStorageKey: null,
    isDefault: false,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('DeleteSignerUseCase', () => {
  it('throws NotFoundException when signer does not exist', async () => {
    const signers = {
      findById: vi.fn().mockResolvedValue(null),
      softDelete: vi.fn(),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new DeleteSignerUseCase(signers, createAuditLog)

    await expect(useCase.execute('missing', ACTOR_ID)).rejects.toThrow(
      NotFoundException,
    )
    expect(signers.softDelete).not.toHaveBeenCalled()
  })

  it('soft deletes signer and records audit log', async () => {
    const existing = sampleSigner()
    const signers = {
      findById: vi.fn().mockResolvedValue(existing),
      softDelete: vi.fn().mockResolvedValue(undefined),
    } as unknown as ICorrespondenceSignerRepository
    const auditExecute = vi.fn().mockResolvedValue(undefined)
    const createAuditLog = {
      execute: auditExecute,
    } as unknown as CreateAuditLogUseCase

    const useCase = new DeleteSignerUseCase(signers, createAuditLog)
    await useCase.execute(existing.id, ACTOR_ID)

    expect(signers.softDelete).toHaveBeenCalledWith(existing.id)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-signers.delete',
        resource: 'correspondence_signer',
        resourceId: existing.id,
      }),
    )
  })
})
