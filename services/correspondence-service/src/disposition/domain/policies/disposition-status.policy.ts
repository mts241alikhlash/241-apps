import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { DispositionStatus } from '../../../shared/domain/enums.js'

export function parseDispositionDueDate(raw: string | Date): Date {
  const parsed = raw instanceof Date ? new Date(raw.getTime()) : new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Tanggal tenggat disposisi tidak valid')
  }
  return parsed
}

export function resolveDispositionCompletedAt(
  currentStatus: DispositionStatus,
  currentCompletedAt: Date | null,
  nextStatus?: DispositionStatus,
): Date | null | undefined {
  if (nextStatus === undefined) {
    return undefined
  }
  if (nextStatus === 'DONE') {
    return currentStatus === 'DONE'
      ? (currentCompletedAt ?? new Date())
      : new Date()
  }
  return null
}

export function assertOwnDisposition<T extends { assigneeUserId: string }>(
  disposition: T | null,
  userId: string,
): asserts disposition is T {
  if (!disposition || disposition.assigneeUserId !== userId) {
    throw new NotFoundException('Disposisi tidak ditemukan')
  }
}
