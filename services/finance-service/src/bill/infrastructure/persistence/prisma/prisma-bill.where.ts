import type { Prisma } from '../../../../generated/prisma/client.js'
import type { ListBillsRepoFilter } from '../../../domain/repositories/bill.repository.js'

function resolveStatusFilter(
  filter: ListBillsRepoFilter,
): Prisma.StudentBillWhereInput['status'] | undefined {
  if (!filter.overdueOnly) {
    return filter.status
  }
  if (filter.status !== undefined) {
    return filter.status === 'OPEN' || filter.status === 'PARTIAL'
      ? filter.status
      : { in: [] }
  }
  return { in: ['OPEN', 'PARTIAL'] }
}

export function buildBillWhere(
  filter: ListBillsRepoFilter,
): Prisma.StudentBillWhereInput {
  const search = filter.search?.trim()
  const statusFilter = resolveStatusFilter(filter)

  return {
    ...(filter.payerUserId !== undefined && {
      payerUserId: filter.payerUserId,
    }),
    ...(filter.payerKind !== undefined && { payerKind: filter.payerKind }),
    ...(filter.academicYearId !== undefined && {
      academicYearId: filter.academicYearId,
    }),
    ...(filter.semesterId !== undefined && { semesterId: filter.semesterId }),
    ...(statusFilter !== undefined && { status: statusFilter }),
    ...(filter.overdueOnly &&
      filter.todayWib && {
        dueDate: { lt: filter.todayWib },
      }),
    ...(filter.isOpeningBalance !== undefined && {
      isOpeningBalance: filter.isOpeningBalance,
    }),
    ...(filter.periodYear !== undefined && { periodYear: filter.periodYear }),
    ...(filter.periodMonth !== undefined && {
      periodMonth: filter.periodMonth,
    }),
    ...(filter.fundId !== undefined && {
      items: { some: { fundId: filter.fundId } },
    }),
    ...(search && {
      OR: [
        { billNumber: { contains: search, mode: 'insensitive' } },
        { payerNameSnapshot: { contains: search, mode: 'insensitive' } },
        { payerCodeSnapshot: { contains: search, mode: 'insensitive' } },
        { note: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
}
