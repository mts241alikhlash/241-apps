import { NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaCorrespondenceSignerRepository } from './prisma-correspondence-signer.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function makeSignerRow(
  overrides?: Partial<{
    id: string
    isDefault: boolean
    isActive: boolean
    deletedAt: Date | null
  }>,
) {
  return {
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
    ...overrides,
  }
}

describe('PrismaCorrespondenceSignerRepository', () => {
  it('acquires advisory lock and clears other default signers inside one transaction on create and update', async () => {
    const lockCalls: string[] = []
    const findFirst = vi
      .fn()
      .mockResolvedValue(
        makeSignerRow({ id: 'signer-2', isDefault: false, isActive: true }),
      )
    const updateMany = vi.fn().mockResolvedValue({ count: 1 })
    const create = vi.fn().mockResolvedValue(makeSignerRow())
    const update = vi.fn().mockResolvedValue(makeSignerRow())

    const tx = {
      $executeRaw: vi.fn(
        (strings: TemplateStringsArray, ...values: unknown[]) => {
          if (strings.join('?').includes('pg_advisory_xact_lock')) {
            lockCalls.push(String(values[0]))
          }
          return Promise.resolve(1)
        },
      ),
      correspondenceSigner: {
        findFirst,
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

    expect(lockCalls).toEqual(['correspondence_signer:default'])
    expect(updateMany).toHaveBeenCalledWith({
      where: { deletedAt: null, isDefault: true },
      data: { isDefault: false },
    })
    expect(create).toHaveBeenCalledTimes(1)

    vi.clearAllMocks()
    lockCalls.length = 0

    await repo.update('signer-2', { isDefault: true })
    expect(lockCalls).toEqual(['correspondence_signer:default'])
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'signer-2', deletedAt: null },
    })
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { not: 'signer-2' }, deletedAt: null, isDefault: true },
      data: { isDefault: false },
    })
    expect(update).toHaveBeenCalledWith({
      where: { id: 'signer-2', deletedAt: null },
      data: { isDefault: true },
    })
  })

  it('enforces deletedAt null and maps P2025 to NotFoundException on update, setSignatureKey, and softDelete', async () => {
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      correspondenceSigner: {
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn(),
        update: vi.fn().mockRejectedValue(p2025()),
      },
    }
    const directUpdate = vi.fn().mockRejectedValue(p2025())
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
      correspondenceSigner: {
        update: directUpdate,
      },
    } as unknown as PrismaService

    const repo = new PrismaCorrespondenceSignerRepository(prisma)

    await expect(
      repo.update('deleted-id', { name: 'Nama Baru' }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      repo.setSignatureKey('deleted-id', 'correspondence/signatures/a.png'),
    ).rejects.toThrow(NotFoundException)
    expect(directUpdate).toHaveBeenCalledWith({
      where: { id: 'deleted-id', deletedAt: null },
      data: { signatureStorageKey: 'correspondence/signatures/a.png' },
    })

    await expect(repo.softDelete('deleted-id')).rejects.toThrow(
      NotFoundException,
    )
    expect(directUpdate).toHaveBeenCalledWith({
      where: { id: 'deleted-id', deletedAt: null },
      data: {
        deletedAt: expect.any(Date),
        isActive: false,
        isDefault: false,
      },
    })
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
