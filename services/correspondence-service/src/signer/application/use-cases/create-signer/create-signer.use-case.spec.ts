import { BadRequestException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type {
  CreateCorrespondenceSignerRepoInput,
  ICorrespondenceSignerRepository,
} from '../../../domain/repositories/correspondence-signer.repository.js'
import { CreateSignerUseCase } from './create-signer.use-case.js'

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
    isDefault: true,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('CreateSignerUseCase', () => {
  it('creates signer with single-default guarantee and records audit log', async () => {
    const store: CorrespondenceSignerRecord[] = [
      sampleSigner({ id: 'old-default', isDefault: true }),
    ]
    const signers = {
      create: vi.fn((input: CreateCorrespondenceSignerRepoInput) => {
        if (input.isDefault) {
          for (const row of store) {
            row.isDefault = false
          }
        }
        const created = sampleSigner({
          id: '44444444-4444-4444-8444-444444444444',
          ...input,
        })
        store.push(created)
        return Promise.resolve(created)
      }),
    } as unknown as ICorrespondenceSignerRepository

    const auditExecute = vi.fn().mockResolvedValue(undefined)
    const createAuditLog = {
      execute: auditExecute,
    } as unknown as CreateAuditLogUseCase

    const useCase = new CreateSignerUseCase(signers, createAuditLog)
    const created = await useCase.execute({
      actorId: ACTOR_ID,
      name: '  Ust. Ridwan Kamil, M.Pd.  ',
      title: '  Plh. Kepala Madrasah  ',
      nip: '   ',
      isDefault: true,
    })

    expect(created.name).toBe('Ust. Ridwan Kamil, M.Pd.')
    expect(created.title).toBe('Plh. Kepala Madrasah')
    expect(created.nip).toBeNull()
    expect(created.isDefault).toBe(true)
    expect(store[0].isDefault).toBe(false)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-signers.create',
        resource: 'correspondence_signer',
        resourceId: created.id,
      }),
    )
  })

  it('rejects setting isDefault true on an inactive signer', async () => {
    const signers = {
      create: vi.fn(),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new CreateSignerUseCase(signers, createAuditLog)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        name: 'Pejabat Lama',
        title: 'Wakamad',
        isDefault: true,
        isActive: false,
      }),
    ).rejects.toThrow(BadRequestException)
    expect(signers.create).not.toHaveBeenCalled()
  })

  it('rejects blank name or title', async () => {
    const signers = {
      create: vi.fn(),
    } as unknown as ICorrespondenceSignerRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new CreateSignerUseCase(signers, createAuditLog)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        name: '   ',
        title: 'Kepala Madrasah',
      }),
    ).rejects.toThrow(BadRequestException)
  })
})
