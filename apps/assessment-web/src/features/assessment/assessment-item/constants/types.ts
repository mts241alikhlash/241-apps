import type { AssessmentType } from '../types'
import { ASSESSMENT_TYPES } from '../types'

export const ASSESSMENT_TYPE_LABELS: Record<AssessmentType, string> = {
  DAILY: 'Harian',
  ASSIGNMENT: 'Tugas',
  PRACTICAL: 'Praktikum',
  MIDTERM: 'ASTS',
  FINAL: 'ASAS',
}

export const ASSESSMENT_TYPE_ORDER: Record<AssessmentType, number> = {
  DAILY: 0,
  ASSIGNMENT: 1,
  PRACTICAL: 2,
  MIDTERM: 3,
  FINAL: 4,
}

export { ASSESSMENT_TYPES }

export function isAssessmentType(value: string): value is AssessmentType {
  return value in ASSESSMENT_TYPE_ORDER
}

export function assessmentTypeLabel(type: string): string {
  return isAssessmentType(type) ? ASSESSMENT_TYPE_LABELS[type] : type
}
