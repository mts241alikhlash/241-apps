import type { AssessmentType } from '@/features/assessment/assessment-item'

export interface AssessmentWeight {
  type: AssessmentType
  weight: number
}

export interface ReplaceAssessmentWeightsPayload {
  teachingAssignmentId: string
  weights: AssessmentWeight[]
}

export type WeightPart = 'SUMATIF' | 'FINAL'

export type PartWeights = Record<WeightPart, number>

export const WEIGHT_PARTS: WeightPart[] = ['SUMATIF', 'FINAL']

export const WEIGHT_PART_LABELS: Record<WeightPart, string> = {
  SUMATIF: 'Sumatif',
  FINAL: 'ASAS',
}

export const ASSESSMENT_WEIGHT_TOTAL = 100

export const emptyPartWeights = (): PartWeights => ({ SUMATIF: 0, FINAL: 0 })

const twoDecimals = (value: number) => Math.round(value * 100) / 100

export function toPartWeights(rows: AssessmentWeight[]): PartWeights {
  const parts = emptyPartWeights()
  for (const row of rows) {
    if (row.type === 'FINAL') parts.FINAL += Number(row.weight)
    else parts.SUMATIF += Number(row.weight)
  }
  return {
    SUMATIF: twoDecimals(parts.SUMATIF),
    FINAL: twoDecimals(parts.FINAL),
  }
}

export function toWeightRows(parts: PartWeights): AssessmentWeight[] {
  return [
    { type: 'DAILY', weight: parts.SUMATIF },
    { type: 'FINAL', weight: parts.FINAL },
  ]
}
