import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type {
  CashierDepositSourceRef,
  DepositCandidateSourceRecord,
} from '../entities/cashier-deposit.entity.js'

export function cashierDepositSourceKey(ref: CashierDepositSourceRef): string {
  return `${ref.sourceType}:${ref.sourceId}`
}

export function normalizeDepositItems(
  items: readonly CashierDepositSourceRef[],
): CashierDepositSourceRef[] {
  const seen = new Set<string>()
  const unique: CashierDepositSourceRef[] = []

  for (const item of items) {
    const sourceId = item.sourceId.trim()
    if (!sourceId) continue
    const normalized: CashierDepositSourceRef = {
      sourceType: item.sourceType,
      sourceId,
    }
    const key = cashierDepositSourceKey(normalized)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(normalized)
  }

  if (unique.length === 0) {
    throw new BadRequestException(
      'Minimal satu penerimaan kas tunai wajib dipilih',
    )
  }
  return unique
}

export function validateDepositCandidateSources(
  requestedItems: readonly CashierDepositSourceRef[],
  candidates: readonly DepositCandidateSourceRecord[],
  allowedDepositId?: string,
): DepositCandidateSourceRecord[] {
  const byKey = new Map(
    candidates.map((candidate) => [
      cashierDepositSourceKey(candidate),
      candidate,
    ]),
  )
  const resolved: DepositCandidateSourceRecord[] = []

  for (const ref of requestedItems) {
    const candidate = byKey.get(cashierDepositSourceKey(ref))
    if (!candidate) {
      throw new NotFoundException('Dokumen penerimaan tunai tidak ditemukan')
    }

    if (candidate.sourceType === 'BILL_PAYMENT') {
      if (candidate.sourceStatus !== 'POSTED') {
        throw new ConflictException(
          `Kuitansi ${candidate.documentNumber} berstatus ${candidate.sourceStatus} dan tidak dapat disetor`,
        )
      }
      if (
        candidate.paymentMethod !== 'CASH' ||
        candidate.cashAccountType !== 'CASH'
      ) {
        throw new ConflictException(
          `Kuitansi ${candidate.documentNumber} bukan pembayaran kas tunai`,
        )
      }
    } else if (candidate.sourceType === 'SAVINGS_DEPOSIT') {
      if (candidate.sourceStatus !== 'POSTED') {
        throw new ConflictException(
          `Slip tabungan ${candidate.documentNumber} berstatus ${candidate.sourceStatus} dan tidak dapat disetor`,
        )
      }
      if (candidate.savingsType !== 'DEPOSIT') {
        throw new ConflictException(
          `Transaksi tabungan ${candidate.documentNumber} bukan setoran tabungan`,
        )
      }
      if (candidate.cashAccountType !== 'CASH') {
        throw new ConflictException(
          `Slip tabungan ${candidate.documentNumber} bukan penerimaan kas tunai`,
        )
      }
    } else {
      if (candidate.sourceStatus !== 'APPROVED') {
        throw new ConflictException(
          `Transaksi kas ${candidate.documentNumber} berstatus ${candidate.sourceStatus} dan tidak dapat disetor`,
        )
      }
      if (candidate.cashDirection !== 'INFLOW') {
        throw new ConflictException(
          `Transaksi kas ${candidate.documentNumber} bukan pemasukan kas`,
        )
      }
      if (candidate.cashAccountType !== 'CASH') {
        throw new ConflictException(
          `Transaksi kas ${candidate.documentNumber} bukan akun kas tunai`,
        )
      }
    }

    if (
      candidate.activeDepositId !== null &&
      candidate.activeDepositId !== allowedDepositId
    ) {
      throw new ConflictException(
        `Dokumen ${candidate.documentNumber} sudah masuk pada setoran aktif lain`,
      )
    }

    resolved.push(candidate)
  }

  return resolved
}
