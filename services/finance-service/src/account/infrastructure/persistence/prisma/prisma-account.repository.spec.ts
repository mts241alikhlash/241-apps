import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { PrismaAccountRepository } from './prisma-account.repository.js'

describe('PrismaAccountRepository.allocateCashPostingAccount', () => {
  it('acquires advisory lock and allocates next unused 11xx code under 1100', async () => {
    const lockCalls: string[] = []
    const create = vi.fn((args: { data: Record<string, unknown> }) =>
      Promise.resolve({
        ...args.data,
        deletedAt: null,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      }),
    )
    const tx = {
      $executeRaw: vi.fn(
        (strings: TemplateStringsArray, ...values: unknown[]) => {
          if (strings.join('?').includes('pg_advisory_xact_lock')) {
            lockCalls.push(String(values[0]))
          }
          return Promise.resolve(1)
        },
      ),
      account: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'coa-1100',
          code: '1100',
          isPosting: false,
        }),
        findMany: vi
          .fn()
          .mockResolvedValue([
            { code: '1100' },
            { code: '1101' },
            { code: '1102' },
          ]),
        create,
      },
    }

    const prisma = {
      ...tx,
      $transaction: vi.fn((fn: (client: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    } as unknown as PrismaService

    const repo = new PrismaAccountRepository(prisma)
    const created = await repo.allocateCashPostingAccount('Bank BRI BOS')

    expect(lockCalls).toEqual(['coa:11xx_allocation'])
    expect(created.code).toBe('1103')
    expect(created.type).toBe('ASSET')
    expect(created.normalBalance).toBe('DEBIT')
    expect(created.parentId).toBe('coa-1100')
    expect(created.isPosting).toBe(true)
    expect(created.isSystem).toBe(false)
  })

  it('throws 404 when header 1100 is missing and 409 when 1101..1199 are exhausted', async () => {
    const missingTx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      account: {
        findFirst: vi.fn().mockResolvedValue(null),
        findMany: vi.fn(),
      },
    }
    const missingRepo = new PrismaAccountRepository({
      ...missingTx,
      $transaction: vi.fn((fn: (c: typeof missingTx) => Promise<unknown>) =>
        fn(missingTx),
      ),
    } as unknown as PrismaService)

    await expect(
      missingRepo.allocateCashPostingAccount('Bank X'),
    ).rejects.toThrow(NotFoundException)

    const fullCodes = Array.from({ length: 100 }, (_, i) => ({
      code: `11${String(i).padStart(2, '0')}`,
    }))
    const fullTx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      account: {
        findFirst: vi.fn().mockResolvedValue({ id: 'coa-1100', code: '1100' }),
        findMany: vi.fn().mockResolvedValue(fullCodes),
      },
    }
    const fullRepo = new PrismaAccountRepository({
      ...fullTx,
      $transaction: vi.fn((fn: (c: typeof fullTx) => Promise<unknown>) =>
        fn(fullTx),
      ),
    } as unknown as PrismaService)

    await expect(
      fullRepo.allocateCashPostingAccount('Bank Overflow'),
    ).rejects.toThrow(ConflictException)
  })
})
