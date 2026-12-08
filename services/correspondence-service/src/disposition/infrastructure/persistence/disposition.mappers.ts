import { NotFoundException } from '@nestjs/common'
import {
  type LetterDisposition,
  Prisma,
} from '../../../generated/prisma/client.js'
import type {
  DispositionIncomingLetterSummary,
  LetterDispositionRecord,
  LetterDispositionWithLetterRecord,
} from '../../domain/entities/letter-disposition.entity.js'
import type { UpdateDispositionRepoInput } from '../../domain/repositories/letter-disposition.repository.js'

export type DispositionWithLetterRow = LetterDisposition & {
  incomingLetter: DispositionIncomingLetterSummary
}

function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

export function mapDispositionPrismaError(error: unknown): never {
  if (isPrismaKnownError(error, 'P2025')) {
    throw new NotFoundException('Disposisi tidak ditemukan')
  }
  if (isPrismaKnownError(error, 'P2003')) {
    throw new NotFoundException('Surat masuk tidak ditemukan')
  }
  throw error
}

export function mapDispositionRow(
  row: LetterDisposition,
): LetterDispositionRecord {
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

export function mapDispositionWithLetterRow(
  row: DispositionWithLetterRow,
): LetterDispositionWithLetterRecord {
  const { incomingLetter, ...disposition } = row
  return {
    ...mapDispositionRow(disposition),
    incomingLetter: { ...incomingLetter },
  }
}

export function buildDispositionUpdateData(
  input: UpdateDispositionRepoInput,
): Prisma.LetterDispositionUncheckedUpdateInput {
  return {
    ...(input.instruction !== undefined && { instruction: input.instruction }),
    ...(input.dueDate !== undefined && { dueDate: input.dueDate }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.completionNote !== undefined && {
      completionNote: input.completionNote,
    }),
    ...(input.completedAt !== undefined && { completedAt: input.completedAt }),
    updatedById: input.updatedById,
  }
}
