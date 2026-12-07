import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'
import { ListSignersUseCase } from './list-signers.use-case.js'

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

describe('ListSignersUseCase', () => {
  it('lists active signers by default and forwards includeInactive when requested', async () => {
    const active = sampleSigner()
    const signers = {
      findAll: vi.fn().mockResolvedValue([active]),
    } as unknown as ICorrespondenceSignerRepository

    const useCase = new ListSignersUseCase(signers)

    const defaultResult = await useCase.execute()
    expect(signers.findAll).toHaveBeenCalledWith(false)
    expect(defaultResult).toEqual([active])

    await useCase.execute({ includeInactive: true })
    expect(signers.findAll).toHaveBeenCalledWith(true)
  })
})
