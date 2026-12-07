import { ConflictException, NotFoundException } from '@nestjs/common'
import {
  type IncomingLetter,
  type LetterDisposition,
  Prisma,
} from '../../../generated/prisma/client.js'
import type {
  IncomingLetterDispositionRecord,
  IncomingLetterRecord,
} from '../../domain/entities/incoming-letter.entity.js'
import type { UpdateIncomingLetterRepoInput } from '../../domain/repositories/incoming-letter.repository.js'

export type IncomingLetterRow = IncomingLetter & {
  dispositions?: LetterDisposition[]
}

export function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

export function mapIncomingPrismaError(error: unknown): never {
  if (isPrismaKnownError(error, 'P2025')) {
    throw new NotFoundException('Surat masuk tidak ditemukan')
  }
  if (isPrismaKnownError(error, 'P2002')) {
    throw new ConflictException('Nomor agenda surat masuk sudah digunakan')
  }
  if (isPrismaKnownError(error, 'P2003')) {
    throw new NotFoundException('Referensi surat masuk tidak ditemukan')
  }
  throw error
}

function mapDispositionRow(
  row: LetterDisposition,
): IncomingLetterDispositionRecord {
  return {
    id: row.id,
    incomingLetterId: row.incomingLetterId,
    assigneeUserId: row.assigneeUserId,
    assigneeNameSnapshot: row.assigneeNameSnapshot,
    assigneePositionSnapshot: row.assigneePositionSnapshot,
    instruction: row.instruction,
    dueDate: row.dueDate,
    status: row.status,
    completionNote: row.completionNote,
    assignedById: row.assignedById,
    updatedById: row.updatedById,
    completedAt: row.completedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  }
}

export function mapIncomingLetterRow(
  row: IncomingLetterRow,
): IncomingLetterRecord {
  const { dispositions, ...letter } = row
  return {
    ...letter,
    dispositions: (dispositions ?? []).map(mapDispositionRow),
  }
}

export function buildIncomingUpdateData(
  input: UpdateIncomingLetterRepoInput,
): Prisma.IncomingLetterUncheckedUpdateInput {
  return {
    ...(input.originLetterNumber !== undefined && {
      originLetterNumber: input.originLetterNumber,
    }),
    ...(input.letterDate !== undefined && { letterDate: input.letterDate }),
    ...(input.receivedDate !== undefined && {
      receivedDate: input.receivedDate,
    }),
    ...(input.senderName !== undefined && { senderName: input.senderName }),
    ...(input.subject !== undefined && { subject: input.subject }),
    ...(input.urgency !== undefined && { urgency: input.urgency }),
    ...(input.summary !== undefined && { summary: input.summary }),
    updatedById: input.updatedById,
  }
}
