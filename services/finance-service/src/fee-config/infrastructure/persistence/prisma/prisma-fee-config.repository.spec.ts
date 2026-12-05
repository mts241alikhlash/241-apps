import { ConflictException } from '@nestjs/common'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaFeeConfigRepository } from './prisma-fee-config.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('PrismaFeeConfigRepository', () => {
  it('filters deletedAt: null and maps FeeType Decimal to bigint cents', async () => {
    const feeType = {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'ft-1',
          code: 'SPP_BULANAN',
          name: 'SPP Bulanan',
          fundId: 'fund-spp',
          categoryId: 'cat-spp',
          receivableCoaId: 'coa-1201',
          revenueCoaId: 'coa-4101',
          billingCycle: 'MONTHLY',
          defaultAmount: { toString: () => '150000.00' },
          isActive: true,
          deletedAt: null,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ]),
    }
    const repo = new PrismaFeeConfigRepository({
      feeType,
    } as unknown as PrismaService)

    const rows = await repo.listFeeTypes({ isActive: true, search: 'SPP' })

    expect(feeType.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null, isActive: true }),
      }),
    )
    expect(rows[0]?.defaultAmountCents).toBe(150_000_00n)
  })

  it('maps P2002 unique code violation on FeeType and FeePackage to 409 ConflictException', async () => {
    const p2002 = new Prisma.PrismaClientKnownRequestError('Duplicate', {
      code: 'P2002',
      clientVersion: '7.0.0',
    })
    const prisma = {
      feeType: { create: vi.fn().mockRejectedValue(p2002) },
      feePackage: { create: vi.fn().mockRejectedValue(p2002) },
    } as unknown as PrismaService
    const repo = new PrismaFeeConfigRepository(prisma)

    await expect(
      repo.createFeeType({
        code: 'SPP_BULANAN',
        name: 'SPP',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        receivableCoaId: 'coa-1201',
        revenueCoaId: 'coa-4101',
        billingCycle: 'MONTHLY',
        defaultAmountCents: 150_000_00n,
        isActive: true,
      }),
    ).rejects.toThrow(ConflictException)

    await expect(
      repo.createFeePackage({
        code: 'PAKET_PPDB',
        name: 'Paket PPDB',
        description: null,
        maxInstallmentSemesters: 4,
        isActive: true,
        items: [{ feeTypeId: 'ft-1', amountCents: 900_000_00n, sortOrder: 1 }],
      }),
    ).rejects.toThrow(ConflictException)
  })

  it('replaces FeePackage items atomically inside $transaction on updateFeePackage', async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 })
    const update = vi.fn().mockResolvedValue({
      id: 'pkg-1',
      code: 'PAKET_PPDB',
      name: 'Paket Baru',
      description: null,
      maxInstallmentSemesters: 4,
      isActive: true,
      deletedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
      items: [
        {
          id: 'item-2',
          feePackageId: 'pkg-1',
          feeTypeId: 'ft-1',
          amount: { toString: () => '900000.00' },
          sortOrder: 0,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    })
    const tx = {
      feePackageItem: { deleteMany },
      feePackage: { update },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    } as unknown as PrismaService

    const repo = new PrismaFeeConfigRepository(prisma)
    const updated = await repo.updateFeePackage('pkg-1', {
      name: 'Paket Baru',
      items: [{ feeTypeId: 'ft-1', amountCents: 900_000_00n, sortOrder: 0 }],
    })

    expect(deleteMany).toHaveBeenCalledWith({
      where: { feePackageId: 'pkg-1' },
    })
    expect(updated.items[0]?.amountCents).toBe(900_000_00n)
  })
})
