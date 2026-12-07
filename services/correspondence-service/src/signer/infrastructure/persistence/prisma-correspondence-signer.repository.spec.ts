import type { PrismaService } from '../../../core/database/prisma.service.js'
import { PrismaCorrespondenceSignerRepository } from './prisma-correspondence-signer.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('PrismaCorrespondenceSignerRepository', () => {
  it('clears other default signers inside one transaction when creating or updating a default signer', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 })
    const create = vi.fn().mockResolvedValue({
      id: 'signer-2',
      employeeId: null,
      userId: null,
      name: 'Kepala Baru',
      title: 'Kepala Madrasah',
      nip: null,
      signatureStorageKey: null,
      isDefault: true,
      isActive: true,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    })
    const update = vi.fn().mockResolvedValue({
      id: 'signer-2',
      employeeId: null,
      userId: null,
      name: 'Kepala Baru',
      title: 'Kepala Madrasah',
      nip: null,
      signatureStorageKey: null,
      isDefault: true,
      isActive: true,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    })

    const tx = {
      correspondenceSigner: {
        updateMany,
        create,
        update,
      },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService

    const repo = new PrismaCorrespondenceSignerRepository(prisma)

    await repo.create({
      employeeId: null,
      userId: null,
      name: 'Kepala Baru',
      title: 'Kepala Madrasah',
      nip: null,
      isDefault: true,
      isActive: true,
    })

    expect(updateMany).toHaveBeenCalledWith({
      where: { deletedAt: null, isDefault: true },
      data: { isDefault: false },
    })
    expect(create).toHaveBeenCalledTimes(1)

    vi.clearAllMocks()
    await repo.update('signer-2', { isDefault: true })
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { not: 'signer-2' }, deletedAt: null, isDefault: true },
      data: { isDefault: false },
    })
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('checks signerSnapshot JSON path for retained signature key', async () => {
    const outgoingCount = vi.fn().mockResolvedValue(1)
    const prisma = {
      outgoingLetter: { count: outgoingCount },
    } as unknown as PrismaService

    const repo = new PrismaCorrespondenceSignerRepository(prisma)
    const referenced = await repo.isStorageKeyReferencedBySnapshot(
      'correspondence/signatures/s-1.png',
    )

    expect(referenced).toBe(true)
    expect(outgoingCount).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        signerSnapshot: {
          path: ['signatureStorageKey'],
          equals: 'correspondence/signatures/s-1.png',
        },
      },
    })
  })
})
