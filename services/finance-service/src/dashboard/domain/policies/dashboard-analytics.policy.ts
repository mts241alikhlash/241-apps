import type { ClassroomRef } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { StudentLookupRef } from '../../../platform/student-lookup/student-lookup.port.js'
import type {
  DashboardBillItemRecapRow,
  DashboardClassActivityRecap,
  DashboardDailyReceipts,
  DashboardDailyReceiptSources,
  DashboardOpenPayerReceivableRow,
} from '../entities/dashboard.entity.js'

const ROMAN_GRADE_LEVELS: Record<string, number> = {
  VII: 7,
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12,
}

function parseGradeLevelFromName(name: string): number | null {
  const numeric = /\b(\d{1,2})\b/.exec(name)
  if (numeric?.[1]) {
    const parsed = Number.parseInt(numeric[1], 10)
    if (Number.isFinite(parsed)) return parsed
  }
  const upper = name.toUpperCase()
  for (const [roman, level] of Object.entries(ROMAN_GRADE_LEVELS)) {
    if (new RegExp(`\\b${roman}\\b`).test(upper)) {
      return level
    }
  }
  return null
}

export function computeDailyReceipts(
  dateStr: string,
  sources: DashboardDailyReceiptSources,
): DashboardDailyReceipts {
  let sppCents = 0n
  let ppdbCents = sources.admissionImportNetCents
  const savingsCents = sources.savingsDepositsCents
  let otherCents = 0n

  for (const alloc of sources.paymentAllocations) {
    if (
      alloc.feeTypeCode.toUpperCase().startsWith('SPP') ||
      alloc.categoryCode === 'UANG_SPP'
    ) {
      sppCents += alloc.amountCents
    } else if (alloc.fundCode === 'PPDB') {
      ppdbCents += alloc.amountCents
    } else {
      otherCents += alloc.amountCents
    }
  }

  for (const inflow of sources.cashInflows) {
    if (inflow.categoryCode === 'UANG_SPP') {
      sppCents += inflow.amountCents
    } else if (inflow.fundCode === 'PPDB') {
      ppdbCents += inflow.amountCents
    } else {
      otherCents += inflow.amountCents
    }
  }

  return {
    date: dateStr,
    sppCents,
    ppdbCents,
    savingsCents,
    otherCents,
    totalCents: sppCents + ppdbCents + savingsCents + otherCents,
  }
}

export function splitActiveAndAlumniReceivables(
  rows: readonly DashboardOpenPayerReceivableRow[],
  studentsByUserId: ReadonlyMap<string, StudentLookupRef>,
  totalReceivablesCents: bigint,
): {
  activeStudentReceivablesCents: bigint
  alumniReceivablesCents: bigint
  alumniReceivableCount: number
} {
  let alumniReceivablesCents = 0n
  const alumniPayers = new Set<string>()

  for (const row of rows) {
    if (row.remainingAmountCents <= 0n) continue
    const student = studentsByUserId.get(row.payerUserId)
    if (student?.status === 'GRADUATED') {
      alumniReceivablesCents += row.remainingAmountCents
      alumniPayers.add(row.payerUserId)
    }
  }

  const activeStudentReceivablesCents =
    totalReceivablesCents > alumniReceivablesCents
      ? totalReceivablesCents - alumniReceivablesCents
      : 0n

  return {
    activeStudentReceivablesCents,
    alumniReceivablesCents,
    alumniReceivableCount: alumniPayers.size,
  }
}

interface ResolvedClassBucket {
  classLabel: string
  gradeLevel: number | null
  sortOrder: number
}

function resolveClassBucket(
  payerUserId: string,
  payerKind: DashboardBillItemRecapRow['payerKind'],
  studentsByUserId: ReadonlyMap<string, StudentLookupRef>,
  classroomByUserId: ReadonlyMap<string, ClassroomRef>,
): ResolvedClassBucket {
  const student = studentsByUserId.get(payerUserId)
  if (student?.status === 'GRADUATED') {
    return { classLabel: 'Alumni', gradeLevel: null, sortOrder: 999 }
  }

  const classroom = classroomByUserId.get(payerUserId)
  if (classroom) {
    const classLabel = classroom.name?.trim() || classroom.code
    const gradeLevel =
      classroom.gradeLevel ?? parseGradeLevelFromName(classLabel)
    return {
      classLabel,
      gradeLevel,
      sortOrder: gradeLevel ?? 500,
    }
  }

  if (student?.gradeName?.trim()) {
    const gradeName = student.gradeName.trim()
    const gradeLevel = parseGradeLevelFromName(gradeName)
    return {
      classLabel: gradeName,
      gradeLevel,
      sortOrder: gradeLevel ?? 500,
    }
  }

  if (payerKind === 'APPLICANT') {
    return { classLabel: 'Pendaftar PSB', gradeLevel: null, sortOrder: 900 }
  }

  return { classLabel: 'Lainnya', gradeLevel: null, sortOrder: 950 }
}

export function buildActivityRecapsByClass(
  rows: readonly DashboardBillItemRecapRow[],
  studentsByUserId: ReadonlyMap<string, StudentLookupRef>,
  classroomByUserId: ReadonlyMap<string, ClassroomRef>,
): DashboardClassActivityRecap[] {
  interface MutableGroup {
    classLabel: string
    gradeLevel: number | null
    sortOrder: number
    feeTypeId: string
    feeTypeCode: string
    feeTypeName: string
    fundCode: string
    billedAmountCents: bigint
    paidAmountCents: bigint
    payers: Set<string>
  }

  const groups = new Map<string, MutableGroup>()

  for (const row of rows) {
    const bucket = resolveClassBucket(
      row.payerUserId,
      row.payerKind,
      studentsByUserId,
      classroomByUserId,
    )
    const key = `${bucket.classLabel}::${row.feeTypeId}`
    let group = groups.get(key)
    if (!group) {
      group = {
        classLabel: bucket.classLabel,
        gradeLevel: bucket.gradeLevel,
        sortOrder: bucket.sortOrder,
        feeTypeId: row.feeTypeId,
        feeTypeCode: row.feeTypeCode,
        feeTypeName: row.feeTypeName,
        fundCode: row.fundCode,
        billedAmountCents: 0n,
        paidAmountCents: 0n,
        payers: new Set<string>(),
      }
      groups.set(key, group)
    }

    group.billedAmountCents += row.billedAmountCents
    group.paidAmountCents += row.paidAmountCents
    group.payers.add(row.payerUserId)
  }

  return [...groups.values()]
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder
      const clsCmp = a.classLabel.localeCompare(b.classLabel)
      if (clsCmp !== 0) return clsCmp
      return a.feeTypeName.localeCompare(b.feeTypeName)
    })
    .map((group) => {
      const remainingAmountCents =
        group.billedAmountCents > group.paidAmountCents
          ? group.billedAmountCents - group.paidAmountCents
          : 0n
      const progressPercent =
        group.billedAmountCents > 0n
          ? Math.round(
              (Number(group.paidAmountCents) /
                Number(group.billedAmountCents)) *
                10000,
            ) / 100
          : 0

      return {
        classLabel: group.classLabel,
        gradeLevel: group.gradeLevel,
        feeTypeId: group.feeTypeId,
        feeTypeCode: group.feeTypeCode,
        feeTypeName: group.feeTypeName,
        fundCode: group.fundCode,
        billedAmountCents: group.billedAmountCents,
        paidAmountCents: group.paidAmountCents,
        remainingAmountCents,
        progressPercent,
        payerCount: group.payers.size,
      }
    })
}
