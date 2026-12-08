import { randomUUID } from 'node:crypto'
import { ConflictException, NotFoundException } from '@nestjs/common'
import type { ILetterCategoryRepository } from '../../../category/domain/repositories/letter-category.repository.js'
import type {
  OutgoingLetter,
  Prisma,
} from '../../../generated/prisma/client.js'
import { formatLetterNumber } from '../../../shared/domain/letter-number.policy.js'
import type { OutgoingLetterRecord } from '../../domain/entities/outgoing-letter.entity.js'
import {
  assertOutgoingLetterArchiveUploadable,
  assertOutgoingLetterDeletable,
  assertOutgoingLetterEditable,
  assertOutgoingLetterIssuable,
  assertOutgoingLetterVoidable,
} from '../../domain/policies/outgoing-letter-lifecycle.policy.js'
import type {
  CreateAndIssueOutgoingLetterRepoInput,
  IssueOutgoingLetterRepoInput,
  MarkVoidOutgoingLetterRepoInput,
  ReserveOutgoingLetterRepoInput,
  SetOutgoingArchiveFileRepoInput,
  UpdateOutgoingLetterRepoInput,
} from '../../domain/repositories/outgoing-letter.repository.js'
import {
  buildCreateData,
  buildUpdateData,
  mapOutgoingLetterRow,
  toJsonColumnInput,
} from './outgoing-letter.mappers.js'

export async function lockAndFindActiveLetter(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<OutgoingLetter> {
  await tx.$executeRaw`SELECT "id" FROM "outgoing_letters" WHERE "id" = ${id}::uuid AND "deleted_at" IS NULL FOR UPDATE`
  const current = await tx.outgoingLetter.findFirst({
    where: { id, deletedAt: null },
  })
  if (!current) {
    throw new NotFoundException('Surat keluar tidak ditemukan')
  }
  return current
}

export async function createAndIssueInTx(
  tx: Prisma.TransactionClient,
  categories: ILetterCategoryRepository,
  input: CreateAndIssueOutgoingLetterRepoInput,
): Promise<OutgoingLetterRecord> {
  const sequenceNumber = await categories.allocateNextSequence(
    tx,
    input.categoryId,
    input.letterYear,
  )
  const letterNumber = formatLetterNumber({
    ...input.numbering,
    sequenceNumber,
    letterDate: input.letterDate,
  })
  const row = await tx.outgoingLetter.create({
    data: {
      ...buildCreateData(input),
      status: 'ISSUED',
      sequenceNumber,
      letterNumber,
      letterheadSnapshot: toJsonColumnInput(input.letterheadSnapshot),
      signerSnapshot: toJsonColumnInput(input.signerSnapshot),
      issuedAt: input.issuedAt,
      issuedById: input.issuedById,
    },
  })
  return mapOutgoingLetterRow(row)
}

export async function reserveInTx(
  tx: Prisma.TransactionClient,
  categories: ILetterCategoryRepository,
  input: ReserveOutgoingLetterRepoInput,
): Promise<OutgoingLetterRecord> {
  const sequenceNumber = await categories.allocateNextSequence(
    tx,
    input.categoryId,
    input.letterYear,
  )
  const letterNumber = formatLetterNumber({
    ...input.numbering,
    sequenceNumber,
    letterDate: input.letterDate,
  })
  const row = await tx.outgoingLetter.create({
    data: {
      id: randomUUID(),
      categoryId: input.categoryId,
      mode: input.mode,
      status: 'RESERVED',
      layoutType: input.layoutType,
      letterYear: input.letterYear,
      sequenceNumber,
      letterNumber,
      letterDate: input.letterDate,
      hijriDateText: input.hijriDateText,
      city: input.city,
      subject: input.subject,
      recipientSummary: input.recipientSummary,
      notes: input.notes,
      createdById: input.createdById,
      updatedById: input.createdById,
    },
  })
  return mapOutgoingLetterRow(row)
}

export async function issueInTx(
  tx: Prisma.TransactionClient,
  categories: ILetterCategoryRepository,
  id: string,
  input: IssueOutgoingLetterRepoInput,
): Promise<OutgoingLetterRecord> {
  const current = await lockAndFindActiveLetter(tx, id)
  assertOutgoingLetterIssuable(current.status)
  if (current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
    throw new ConflictException(
      'Data surat telah diubah oleh permintaan lain, silakan muat ulang',
    )
  }

  let sequenceNumber = current.sequenceNumber
  let letterNumber = current.letterNumber

  if (current.status === 'DRAFT') {
    sequenceNumber = await categories.allocateNextSequence(
      tx,
      current.categoryId,
      current.letterYear,
    )
    letterNumber = formatLetterNumber({
      ...input.numbering,
      sequenceNumber,
      letterDate: current.letterDate,
    })
  } else if (sequenceNumber === null || letterNumber === null) {
    throw new ConflictException('Nomor reservasi surat tidak valid')
  }

  const row = await tx.outgoingLetter.update({
    where: { id, deletedAt: null },
    data: {
      status: 'ISSUED',
      subject: input.subject,
      sequenceNumber,
      letterNumber,
      letterheadSnapshot: toJsonColumnInput(input.letterheadSnapshot),
      signerSnapshot: toJsonColumnInput(input.signerSnapshot),
      issuedAt: input.issuedAt,
      issuedById: input.issuedById,
      updatedById: input.issuedById,
    },
  })
  return mapOutgoingLetterRow(row)
}

export async function updateInTx(
  tx: Prisma.TransactionClient,
  id: string,
  input: UpdateOutgoingLetterRepoInput,
): Promise<OutgoingLetterRecord> {
  const current = await lockAndFindActiveLetter(tx, id)
  assertOutgoingLetterEditable(current.status)
  const row = await tx.outgoingLetter.update({
    where: { id, deletedAt: null },
    data: buildUpdateData(input),
  })
  return mapOutgoingLetterRow(row)
}

export async function markVoidInTx(
  tx: Prisma.TransactionClient,
  id: string,
  input: MarkVoidOutgoingLetterRepoInput,
): Promise<OutgoingLetterRecord> {
  const current = await lockAndFindActiveLetter(tx, id)
  assertOutgoingLetterVoidable(current.status)
  const row = await tx.outgoingLetter.update({
    where: { id, deletedAt: null },
    data: {
      status: 'VOID',
      voidReason: input.voidReason,
      voidedAt: input.voidedAt,
      voidedById: input.voidedById,
      updatedById: input.voidedById,
    },
  })
  return mapOutgoingLetterRow(row)
}

export async function softDeleteInTx(
  tx: Prisma.TransactionClient,
  id: string,
  actorId: string,
): Promise<void> {
  const current = await lockAndFindActiveLetter(tx, id)
  assertOutgoingLetterDeletable(current.status)
  await tx.outgoingLetter.update({
    where: { id, deletedAt: null },
    data: { deletedAt: new Date(), updatedById: actorId },
  })
}

export async function setArchiveFileInTx(
  tx: Prisma.TransactionClient,
  id: string,
  input: SetOutgoingArchiveFileRepoInput,
): Promise<OutgoingLetterRecord> {
  const current = await lockAndFindActiveLetter(tx, id)
  assertOutgoingLetterArchiveUploadable(current.status)
  const row = await tx.outgoingLetter.update({
    where: { id, deletedAt: null },
    data: {
      archiveFileStorageKey: input.storageKey,
      archiveFileOriginalName: input.originalName,
      archiveFileMimeType: input.mimeType,
      archiveFileSizeBytes: input.sizeBytes,
      updatedById: input.updatedById,
    },
  })
  return mapOutgoingLetterRow(row)
}
