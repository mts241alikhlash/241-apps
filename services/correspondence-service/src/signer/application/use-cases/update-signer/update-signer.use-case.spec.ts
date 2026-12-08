import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type {
  ICorrespondenceSignerRepository,
  UpdateCorrespondenceSignerRepoInput,
} from '../../../domain/repositories/correspondence-signer.repository.js'
import { UpdateSignerUseCase } from './update-signer.use-case.js'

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

describe('UpdateSignerUseCase', () => {
  it('throws NotFoundException when signer does not exist', async () => {
    const signers = {
      findById: vi.fn().mockResolvedValue(null),
      update: vi.fn(),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSignerUseCase(signers, createAuditLog)

    await expect(
      useCase.execute({ id: 'missing', actorId: ACTOR_ID, name: 'Baru' }),
    ).rejects.toThrow(NotFoundException)
    expect(signers.update).not.toHaveBeenCalled()
  })

  it('promotes signer to default, clears other defaults, and records audit log', async () => {
    const existing = sampleSigner({ id: 'signer-2', isDefault: false })
    const otherDefault = sampleSigner({ id: 'signer-1', isDefault: true })
    const signers = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn(
        (id: string, input: UpdateCorrespondenceSignerRepoInput) => {
          if (input.isDefault === true) {
            otherDefault.isDefault = false
          }
          return Promise.resolve({ ...existing, ...input, id })
        },
      ),
    } as unknown as ICorrespondenceSignerRepository
    const auditExecute = vi.fn().mockResolvedValue(undefined)
    const createAuditLog = {
      execute: auditExecute,
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSignerUseCase(signers, createAuditLog)
    const updated = await useCase.execute({
      id: 'signer-2',
      actorId: ACTOR_ID,
      isDefault: true,
    })

    expect(updated.isDefault).toBe(true)
    expect(otherDefault.isDefault).toBe(false)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-signers.update',
        resource: 'correspondence_signer',
        resourceId: 'signer-2',
      }),
    )
  })

  it('clears isDefault automatically when deactivating the current default signer', async () => {
    const existing = sampleSigner({
      id: 'signer-1',
      isDefault: true,
      isActive: true,
    })
    const signers = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn((_id: string, input: UpdateCorrespondenceSignerRepoInput) =>
        Promise.resolve({ ...existing, ...input }),
      ),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSignerUseCase(signers, createAuditLog)
    const updated = await useCase.execute({
      id: 'signer-1',
      actorId: ACTOR_ID,
      isActive: false,
    })

    expect(signers.update).toHaveBeenCalledWith(
      'signer-1',
      expect.objectContaining({ isActive: false, isDefault: false }),
    )
    expect(updated.isDefault).toBe(false)
  })

  it('rejects setting isDefault true when resulting signer is inactive', async () => {
    const existing = sampleSigner({
      id: 'signer-1',
      isActive: false,
      isDefault: false,
    })
    const signers = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn(),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSignerUseCase(signers, createAuditLog)

    await expect(
      useCase.execute({
        id: 'signer-1',
        actorId: ACTOR_ID,
        isDefault: true,
      }),
    ).rejects.toThrow(BadRequestException)
    expect(signers.update).not.toHaveBeenCalled()
  })
})
