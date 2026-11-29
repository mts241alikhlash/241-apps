import type { AssessmentType } from '@/features/assessment/assessment-item'
import {
  ASSESSMENT_TYPES,
  ASSESSMENT_TYPE_LABELS,
  ASSESSMENT_TYPE_ORDER,
} from '@/features/assessment/assessment-item/constants/types'

export interface AssessmentWeight {
  type: AssessmentType
  weight: number
}

export interface ReplaceAssessmentWeightsPayload {
  teachingAssignmentId: string
  weights: AssessmentWeight[]
}

export const WEIGHT_TYPES: AssessmentType[] = [...ASSESSMENT_TYPES]

export const ASSESSMENT_WEIGHT_TOTAL = 100

export function emptyWeightMap(): Record<AssessmentType, number> {
  return Object.fromEntries(
    ASSESSMENT_TYPES.map((type) => [type, 0]),
  ) as Record<AssessmentType, number>
}

export { ASSESSMENT_TYPE_LABELS, ASSESSMENT_TYPE_ORDER }
