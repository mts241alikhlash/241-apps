import type { AttendanceStatus } from '../types'

export const ATTENDANCE_STATUS_OPTIONS: {
  value: AttendanceStatus
  label: string
}[] = [
  { value: 'PRESENT', label: 'Hadir' },
  { value: 'SICK', label: 'Sakit' },
  { value: 'EXCUSED', label: 'Izin' },
  { value: 'ABSENT', label: 'Alpa' },
  { value: 'LATE', label: 'Terlambat' },
]

export function toAttendanceStatus(value: unknown): AttendanceStatus | null {
  const match = ATTENDANCE_STATUS_OPTIONS.find(
    (option) => option.value === value,
  )
  return match?.value ?? null
}

export interface AttendanceSummary {
  total: number
  present: number
  late: number
  excused: number
  sick: number
  absent: number
  undecided: number
}

export function summarizeAttendance(
  rows: { status: AttendanceStatus; needsDecision?: boolean }[],
): AttendanceSummary {
  const summary: AttendanceSummary = {
    total: rows.length,
    present: 0,
    late: 0,
    excused: 0,
    sick: 0,
    absent: 0,
    undecided: 0,
  }
  for (const row of rows) {
    if (row.needsDecision) summary.undecided += 1
    if (row.status === 'PRESENT') summary.present += 1
    else if (row.status === 'LATE') summary.late += 1
    else if (row.status === 'EXCUSED') summary.excused += 1
    else if (row.status === 'SICK') summary.sick += 1
    else if (row.status === 'ABSENT') summary.absent += 1
  }
  return summary
}
