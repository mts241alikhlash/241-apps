import type { StudentWithDetails } from './student.entity.js'

export const STUDENT_SORT_KEYS = [
  'nis',
  'nisn',
  'name',
  'identifier',
  'gender',
  'grade',
  'classroom',
  'status',
] as const

export type StudentSortKey = (typeof STUDENT_SORT_KEYS)[number]
export type StudentSortOrder = 'asc' | 'desc'

const collator = new Intl.Collator('id', { numeric: true })

type SortableStudent = Pick<
  StudentWithDetails,
  'id' | 'nis' | 'nisn' | 'user' | 'grade' | 'enrollments'
>

function textOf(row: SortableStudent, key: StudentSortKey): string {
  switch (key) {
    case 'nis':
      return row.nis
    case 'nisn':
      return row.nisn
    case 'name':
      return row.user.profile?.name ?? ''
    case 'identifier':
      return row.user.identifier
    case 'gender':
      return row.user.profile?.gender ?? ''
    case 'classroom':
      return row.enrollments?.[0]?.classroom.code ?? ''
    case 'status':
      return row.user.isActive ? 'active' : 'inactive'
    case 'grade':
      return ''
  }
}

export function compareStudents(
  key: StudentSortKey,
  order: StudentSortOrder,
): (left: SortableStudent, right: SortableStudent) => number {
  const direction = order === 'desc' ? -1 : 1
  return (left, right) => {
    const primary =
      key === 'grade'
        ? (left.grade?.level ?? 0) - (right.grade?.level ?? 0)
        : collator.compare(textOf(left, key), textOf(right, key))
    if (primary !== 0) return primary * direction
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0
  }
}
