import type { Prisma } from '../../../generated/prisma/client.js'
import type {
  OutgoingLetterSortField,
  SortOrder,
} from '../../domain/entities/outgoing-letter.entity.js'
import type { FindOutgoingLettersFilter } from '../../domain/repositories/outgoing-letter.repository.js'

export function buildOutgoingLetterWhere(
  filter: FindOutgoingLettersFilter,
): Prisma.OutgoingLetterWhereInput {
  const search = filter.search?.trim()
  return {
    deletedAt: null,
    ...(filter.year !== undefined && { letterYear: filter.year }),
    ...(filter.categoryId && { categoryId: filter.categoryId }),
    ...(filter.status && { status: filter.status }),
    ...(search
      ? {
          OR: [
            { letterNumber: { contains: search, mode: 'insensitive' } },
            { subject: { contains: search, mode: 'insensitive' } },
            { recipientSummary: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  }
}

export function buildOutgoingLetterOrderBy(
  sortBy: OutgoingLetterSortField,
  sortOrder: SortOrder,
): Prisma.OutgoingLetterOrderByWithRelationInput[] {
  if (sortBy === 'letterNumber') {
    return [{ letterNumber: sortOrder }, { id: sortOrder }]
  }
  if (sortBy === 'createdAt') {
    return [{ createdAt: sortOrder }, { id: sortOrder }]
  }
  return [{ letterDate: sortOrder }, { id: sortOrder }]
}
