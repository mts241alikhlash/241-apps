import type { Prisma } from '../../../../generated/prisma/client.js'
import type {
  ListSavingsAccountsRepoFilter,
  ListSavingsTransactionsRepoFilter,
} from '../../../domain/repositories/savings.repository.js'

const DAY_MS = 86_400_000

export function buildSavingsAccountWhere(
  filter: ListSavingsAccountsRepoFilter,
): Prisma.StudentSavingsAccountWhereInput {
  return {
    ...(filter.userIds !== undefined && {
      userId: { in: [...filter.userIds] },
    }),
    ...(filter.isActive !== undefined && { isActive: filter.isActive }),
  }
}

export function buildSavingsTransactionWhere(
  filter: ListSavingsTransactionsRepoFilter,
): Prisma.StudentSavingsTransactionWhereInput {
  return {
    savingsAccountId: filter.savingsAccountId,
    ...(filter.type !== undefined && { type: filter.type }),
    ...(filter.status !== undefined && { status: filter.status }),
    ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
      transactionDate: {
        ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
        ...(filter.toDate !== undefined && {
          lt: new Date(filter.toDate.getTime() + DAY_MS),
        }),
      },
    }),
  }
}
