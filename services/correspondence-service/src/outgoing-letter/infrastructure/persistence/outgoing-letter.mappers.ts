import { randomUUID } from 'node:crypto'
import { ConflictException, NotFoundException } from '@nestjs/common'
import {
  type OutgoingLetter,
  Prisma,
} from '../../../generated/prisma/client.js'
import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type {
  LetterheadSnapshot,
  OutgoingLetterRecord,
  SignerSnapshot,
} from '../../domain/entities/outgoing-letter.entity.js'
import type {
  CreateOutgoingLetterRepoInput,
  UpdateOutgoingLetterRepoInput,
} from '../../domain/repositories/outgoing-letter.repository.js'

export function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

export function mapPrismaWriteError(error: unknown): never {
  if (isPrismaKnownError(error, 'P2025')) {
    throw new NotFoundException('Surat keluar tidak ditemukan')
  }
  if (isPrismaKnownError(error, 'P2002')) {
    throw new ConflictException('Nomor surat atau urutan surat sudah digunakan')
  }
  if (isPrismaKnownError(error, 'P2003')) {
    throw new NotFoundException(
      'Referensi kategori, template, atau penandatangan tidak ditemukan',
    )
  }
  throw error
}

export function toJsonColumnInput<T>(
  value: T | null,
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value === null
    ? Prisma.DbNull
    : (value as unknown as Prisma.InputJsonValue)
}

export function mapOutgoingLetterRow(
  row: OutgoingLetter,
): OutgoingLetterRecord {
  return {
    ...row,
    decreeSections:
      row.decreeSections === null
        ? null
        : (row.decreeSections as unknown as DecreeSections),
    letterheadSnapshot:
      row.letterheadSnapshot === null
        ? null
        : (row.letterheadSnapshot as unknown as LetterheadSnapshot),
    signerSnapshot:
      row.signerSnapshot === null
        ? null
        : (row.signerSnapshot as unknown as SignerSnapshot),
  }
}

export function buildCreateData(
  input: CreateOutgoingLetterRepoInput,
): Prisma.OutgoingLetterUncheckedCreateInput {
  return {
    id: randomUUID(),
    categoryId: input.categoryId,
    templateId: input.templateId,
    mode: input.mode,
    status: 'DRAFT',
    layoutType: input.layoutType,
    letterYear: input.letterYear,
    letterDate: input.letterDate,
    hijriDateText: input.hijriDateText,
    city: input.city,
    subject: input.subject,
    recipientSummary: input.recipientSummary,
    attachmentLabel: input.attachmentLabel,
    showRecipientBlock: input.showRecipientBlock,
    recipientHtml: input.recipientHtml,
    showBasmalah: input.showBasmalah,
    showHijriDate: input.showHijriDate,
    showClosingMotto: input.showClosingMotto,
    bodyHtml: input.bodyHtml,
    decreeSections: toJsonColumnInput(input.decreeSections),
    hasAppendix: input.hasAppendix,
    appendixTitle: input.appendixTitle,
    appendixHtml: input.appendixHtml,
    signerId: input.signerId,
    useDigitalSignature: input.useDigitalSignature,
    useDigitalStamp: input.useDigitalStamp,
    subjectEntityType: input.subjectEntityType,
    subjectEntityId: input.subjectEntityId,
    notes: input.notes,
    createdById: input.createdById,
    updatedById: input.updatedById,
  }
}

export function buildUpdateData(
  input: UpdateOutgoingLetterRepoInput,
): Prisma.OutgoingLetterUncheckedUpdateInput {
  return {
    ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
    ...(input.templateId !== undefined && { templateId: input.templateId }),
    ...(input.mode !== undefined && { mode: input.mode }),
    ...(input.layoutType !== undefined && { layoutType: input.layoutType }),
    ...(input.letterYear !== undefined && { letterYear: input.letterYear }),
    ...(input.letterDate !== undefined && { letterDate: input.letterDate }),
    ...(input.hijriDateText !== undefined && {
      hijriDateText: input.hijriDateText,
    }),
    ...(input.city !== undefined && { city: input.city }),
    ...(input.subject !== undefined && { subject: input.subject }),
    ...(input.recipientSummary !== undefined && {
      recipientSummary: input.recipientSummary,
    }),
    ...(input.attachmentLabel !== undefined && {
      attachmentLabel: input.attachmentLabel,
    }),
    ...(input.showRecipientBlock !== undefined && {
      showRecipientBlock: input.showRecipientBlock,
    }),
    ...(input.recipientHtml !== undefined && {
      recipientHtml: input.recipientHtml,
    }),
    ...(input.showBasmalah !== undefined && {
      showBasmalah: input.showBasmalah,
    }),
    ...(input.showHijriDate !== undefined && {
      showHijriDate: input.showHijriDate,
    }),
    ...(input.showClosingMotto !== undefined && {
      showClosingMotto: input.showClosingMotto,
    }),
    ...(input.bodyHtml !== undefined && { bodyHtml: input.bodyHtml }),
    ...(input.decreeSections !== undefined && {
      decreeSections: toJsonColumnInput(input.decreeSections),
    }),
    ...(input.hasAppendix !== undefined && { hasAppendix: input.hasAppendix }),
    ...(input.appendixTitle !== undefined && {
      appendixTitle: input.appendixTitle,
    }),
    ...(input.appendixHtml !== undefined && {
      appendixHtml: input.appendixHtml,
    }),
    ...(input.signerId !== undefined && { signerId: input.signerId }),
    ...(input.useDigitalSignature !== undefined && {
      useDigitalSignature: input.useDigitalSignature,
    }),
    ...(input.useDigitalStamp !== undefined && {
      useDigitalStamp: input.useDigitalStamp,
    }),
    ...(input.subjectEntityType !== undefined && {
      subjectEntityType: input.subjectEntityType,
    }),
    ...(input.subjectEntityId !== undefined && {
      subjectEntityId: input.subjectEntityId,
    }),
    ...(input.notes !== undefined && { notes: input.notes }),
    updatedById: input.updatedById,
  }
}
