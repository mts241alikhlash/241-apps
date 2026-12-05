import type { Prisma } from '../../../../generated/prisma/client.js'
import type { ListPaymentsRepoFilter } from '../../../domain/repositories/payment.repository.js'

const DAY_MS = 86_400_000

export function buildPaymentWhere(
  filter: ListPaymentsRepoFilter,
): Prisma.StudentPaymentWhereInput {
  return {
    ...(filter.payerUserId !== undefined && {
      payerUserId: filter.payerUserId,
    }),
    ...(filter.cashAccountId !== undefined && {
      cashAccountId: filter.cashAccountId,
    }),
    ...(filter.status !== undefined && { status: filter.status }),
    ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
      paymentDate: {
        ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
        ...(filter.toDate !== undefined && {
          lt: new Date(filter.toDate.getTime() + DAY_MS),
        }),
      },
    }),
  }
}
