import type { Prisma } from '../../../generated/prisma/client.js'
import type { FindMyDispositionsFilter } from '../../domain/repositories/letter-disposition.repository.js'

const MAX_PG_INT4 = 2_147_483_647

export const INCOMING_LETTER_SUMMARY_SELECT = {
  id: true,
  agendaYear: true,
  agendaNumber: true,
  originLetterNumber: true,
  letterDate: true,
  receivedDate: true,
  senderName: true,
  subject: true,
  urgency: true,
  summary: true,
  fileStorageKey: true,
  fileOriginalName: true,
  fileMimeType: true,
  fileSizeBytes: true,
} satisfies Prisma.IncomingLetterSelect

function buildSearchFilter(
  rawSearch?: string,
): Prisma.LetterDispositionWhereInput {
  const search = rawSearch?.trim()
  if (!search) {
    return {}
  }
  const orConditions: Prisma.LetterDispositionWhereInput[] = [
    { instruction: { contains: search, mode: 'insensitive' } },
    { incomingLetter: { subject: { contains: search, mode: 'insensitive' } } },
    {
      incomingLetter: {
        senderName: { contains: search, mode: 'insensitive' },
      },
    },
    {
      incomingLetter: {
        originLetterNumber: { contains: search, mode: 'insensitive' },
      },
    },
  ]
  if (/^\d+$/.test(search)) {
    const parsed = Number(search)
    if (Number.isSafeInteger(parsed) && parsed > 0 && parsed <= MAX_PG_INT4) {
      orConditions.push({ incomingLetter: { agendaNumber: parsed } })
    }
  }
  return { OR: orConditions }
}

export function buildMyDispositionsWhere(
  userId: string,
  filter: FindMyDispositionsFilter,
): Prisma.LetterDispositionWhereInput {
  return {
    assigneeUserId: userId,
    deletedAt: null,
    incomingLetter: { deletedAt: null },
    ...(filter.status && { status: filter.status }),
    ...buildSearchFilter(filter.search),
  }
}
