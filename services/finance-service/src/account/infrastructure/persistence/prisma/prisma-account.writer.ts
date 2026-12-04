import { randomUUID } from 'node:crypto'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { Account } from '../../../domain/entities/account.entity.js'

const CASH_COA_ALLOCATION_LOCK_KEY = 'coa:11xx_allocation'

export function rethrowAccountUnique(error: unknown, code: string): void {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException(`Account code ${code} already exists`)
  }
}

export async function allocateCashPostingCoa(
  client: Prisma.TransactionClient,
  name: string,
): Promise<Account> {
  await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${CASH_COA_ALLOCATION_LOCK_KEY}))`
  const header = await client.account.findFirst({
    where: { code: '1100', deletedAt: null },
    select: { id: true },
  })
  if (!header) {
    throw new NotFoundException('Parent COA account 1100 not found')
  }

  const existing = await client.account.findMany({
    where: { code: { startsWith: '11' } },
    select: { code: true },
  })
  const usedCodes = new Set(existing.map((row) => row.code))
  let nextCode: string | null = null
  for (let num = 1101; num <= 1199; num++) {
    const candidate = String(num)
    if (!usedCodes.has(candidate)) {
      nextCode = candidate
      break
    }
  }
  if (!nextCode) {
    throw new ConflictException('No available 11xx COA account code under 1100')
  }

  try {
    return await client.account.create({
      data: {
        id: randomUUID(),
        code: nextCode,
        name,
        type: 'ASSET',
        normalBalance: 'DEBIT',
        restriction: null,
        parentId: header.id,
        isPosting: true,
        isSystem: false,
        isActive: true,
      },
    })
  } catch (error: unknown) {
    rethrowAccountUnique(error, nextCode)
    throw error
  }
}
