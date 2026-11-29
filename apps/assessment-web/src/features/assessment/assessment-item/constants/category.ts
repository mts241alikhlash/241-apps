import type { BadgeVariants } from '@mts241alikhlash/ui/badge'
import type { AssessmentItem, AssessmentType } from '../types'
import { ASSESSMENT_TYPE_ORDER } from './types'

export {
  buildGradeFilterOptions,
  gradeIdOf,
  gradeLabelOf,
  gradeLevelOf,
} from '@/features/lookup/classroom'
export {
  ASSESSMENT_TYPES,
  ASSESSMENT_TYPE_LABELS,
  ASSESSMENT_TYPE_ORDER,
  assessmentTypeLabel,
  isAssessmentType,
} from './types'

export type AssessmentCategory = 'CLASSWORK' | 'EXAM'

export interface ClassroomOption {
  id: string
  name: string | null
  code?: string
  gradeId?: string
  grade?: { level: number; name: string } | null
  classroomLevelId?: string
  classroomLevel?: { level?: number; name: string } | null
}

export const CATEGORY_TYPES: Record<AssessmentCategory, AssessmentType[]> = {
  CLASSWORK: ['DAILY', 'ASSIGNMENT', 'PRACTICAL'],
  EXAM: ['MIDTERM', 'FINAL'],
}

export function summarizeGradingStatus(items: AssessmentItem[]): {
  doneCount: number
  label: string
  variant: BadgeVariants['variant']
} {
  const withStudents = items.filter((item) => (item.studentCount ?? 0) > 0)
  if (withStudents.length === 0) {
    return { doneCount: 0, label: 'Belum Ada Siswa', variant: 'outline' }
  }
  const doneCount = withStudents.filter(
    (item) => (item.gradedCount ?? 0) >= (item.studentCount ?? 0),
  ).length
  if (doneCount === items.length) {
    return { doneCount, label: 'Selesai', variant: 'success' }
  }
  const hasAnyScore = withStudents.some((item) => (item.gradedCount ?? 0) > 0)
  if (hasAnyScore) {
    return { doneCount, label: 'Belum Selesai', variant: 'warning' }
  }
  return { doneCount: 0, label: 'Belum Dinilai', variant: 'destructive' }
}

export function compareAssessmentItems(
  left: AssessmentItem,
  right: AssessmentItem,
  subjectName: (item: AssessmentItem) => string,
  classroomName: (item: AssessmentItem) => string,
): number {
  return (
    ASSESSMENT_TYPE_ORDER[left.type] - ASSESSMENT_TYPE_ORDER[right.type] ||
    subjectName(left).localeCompare(subjectName(right), 'id', {
      numeric: true,
    }) ||
    classroomName(left).localeCompare(classroomName(right), 'id', {
      numeric: true,
    }) ||
    left.name.localeCompare(right.name, 'id', { numeric: true })
  )
}

export function isTypeInCategory(
  type: AssessmentType,
  category?: AssessmentCategory,
): boolean {
  if (!category) return true
  return CATEGORY_TYPES[category].includes(type)
}

export function categoryFromRoute(
  meta: Record<string, unknown> | undefined,
): AssessmentCategory | undefined {
  if (meta?.category === 'CLASSWORK' || meta?.category === 'EXAM') {
    return meta.category
  }
  return undefined
}
