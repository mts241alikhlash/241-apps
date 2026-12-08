import type {
  IStudentLookupPort,
  StudentLookupRef,
} from '../../../platform/student-lookup/student-lookup.port.js'
import type {
  CashierDepositRecord,
  UnremittedCashReceiptRecord,
} from '../../domain/entities/cashier-deposit.entity.js'

const STUDENT_LOOKUP_LIMIT = 1000
const FALLBACK_STUDENT_NAME = 'Santri'

async function safeLoadStudentsByUserId(
  studentLookup?: IStudentLookupPort,
): Promise<Map<string, StudentLookupRef>> {
  const map = new Map<string, StudentLookupRef>()
  if (!studentLookup) return map
  try {
    const rows = await studentLookup.searchStudents({
      limit: STUDENT_LOOKUP_LIMIT,
    })
    for (const row of rows) {
      map.set(row.userId, row)
    }
  } catch {
    return map
  }
  return map
}

export async function enrichUnremittedReceipts(
  rows: UnremittedCashReceiptRecord[],
  studentLookup?: IStudentLookupPort,
): Promise<UnremittedCashReceiptRecord[]> {
  const needsLookup = rows.some(
    (row) =>
      row.sourceType === 'SAVINGS_DEPOSIT' &&
      row.counterpartyName.trim().length === 0 &&
      row.counterpartyUserId !== null,
  )
  if (!needsLookup) return rows

  const byUserId = await safeLoadStudentsByUserId(studentLookup)
  return rows.map((row) => {
    if (
      row.sourceType !== 'SAVINGS_DEPOSIT' ||
      row.counterpartyName.trim().length > 0 ||
      !row.counterpartyUserId
    ) {
      return row
    }
    const student = byUserId.get(row.counterpartyUserId)
    return {
      ...row,
      counterpartyName: student?.fullName?.trim() || FALLBACK_STUDENT_NAME,
      counterpartyCode: student?.nis ?? row.counterpartyCode,
    }
  })
}

export async function enrichCashierDeposits(
  deposits: CashierDepositRecord[],
  studentLookup?: IStudentLookupPort,
): Promise<CashierDepositRecord[]> {
  const needsLookup = deposits.some((deposit) =>
    deposit.items.some(
      (item) =>
        item.sourceType === 'SAVINGS_DEPOSIT' &&
        item.counterpartyName.trim().length === 0 &&
        item.counterpartyUserId !== null,
    ),
  )
  if (!needsLookup) return deposits

  const byUserId = await safeLoadStudentsByUserId(studentLookup)
  return deposits.map((deposit) => ({
    ...deposit,
    items: deposit.items.map((item) => {
      if (
        item.sourceType !== 'SAVINGS_DEPOSIT' ||
        item.counterpartyName.trim().length > 0 ||
        !item.counterpartyUserId
      ) {
        return item
      }
      const student = byUserId.get(item.counterpartyUserId)
      return {
        ...item,
        counterpartyName: student?.fullName?.trim() || FALLBACK_STUDENT_NAME,
        counterpartyCode: student?.nis ?? item.counterpartyCode,
      }
    }),
  }))
}
