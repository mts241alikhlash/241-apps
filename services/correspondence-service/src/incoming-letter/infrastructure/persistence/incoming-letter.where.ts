import type { Prisma } from '../../../generated/prisma/client.js'
import type {
  IncomingLetterSortField,
  IncomingSortOrder,
} from '../../domain/entities/incoming-letter.entity.js'
import type { FindIncomingLettersFilter } from '../../domain/repositories/incoming-letter.repository.js'

const MAX_PG_INT4 = 2_147_483_647

export const ACTIVE_DISPOSITIONS_INCLUDE = {
  dispositions: {
    where: { deletedAt: null },
    orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
  },
} satisfies Prisma.IncomingLetterInclude

function buildDispositionFilter(
  status?: FindIncomingLettersFilter['dispositionStatus'],
): Prisma.IncomingLetterWhereInput {
  if (!status) {
    return {}
  }
  if (status === 'NONE') {
    return { dispositions: { none: { deletedAt: null } } }
  }
  return { dispositions: { some: { deletedAt: null, status } } }
}

function buildSearchFilter(
  rawSearch?: string,
): Prisma.IncomingLetterWhereInput {
  const search = rawSearch?.trim()
  if (!search) {
    return {}
  }
  const orConditions: Prisma.IncomingLetterWhereInput[] = [
    { senderName: { contains: search, mode: 'insensitive' } },
    { originLetterNumber: { contains: search, mode: 'insensitive' } },
    { subject: { contains: search, mode: 'insensitive' } },
  ]
  if (/^\d+$/.test(search)) {
    const parsed = Number(search)
    if (Number.isSafeInteger(parsed) && parsed > 0 && parsed <= MAX_PG_INT4) {
      orConditions.push({ agendaNumber: parsed })
    }
  }
  return { OR: orConditions }
}

export function buildIncomingLetterWhere(
  filter: FindIncomingLettersFilter,
): Prisma.IncomingLetterWhereInput {
  return {
    deletedAt: null,
    ...(filter.year !== undefined && { agendaYear: filter.year }),
    ...(filter.urgency && { urgency: filter.urgency }),
    ...buildDispositionFilter(filter.dispositionStatus),
    ...buildSearchFilter(filter.search),
  }
}

export function buildIncomingLetterOrderBy(
  sortBy: IncomingLetterSortField,
  sortOrder: IncomingSortOrder,
): Prisma.IncomingLetterOrderByWithRelationInput[] {
  if (sortBy === 'letterDate') {
    return [{ letterDate: sortOrder }, { id: sortOrder }]
  }
  if (sortBy === 'agendaNumber') {
    return [
      { agendaYear: sortOrder },
      { agendaNumber: sortOrder },
      { id: sortOrder },
    ]
  }
  if (sortBy === 'createdAt') {
    return [{ createdAt: sortOrder }, { id: sortOrder }]
  }
  return [{ receivedDate: sortOrder }, { id: sortOrder }]
}
