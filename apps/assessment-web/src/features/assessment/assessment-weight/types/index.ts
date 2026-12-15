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

export const DEFAULT_PART_WEIGHTS: PartWeights = { SUMATIF: 60, FINAL: 40 }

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

export type SumatifType = Exclude<AssessmentType, 'FINAL'>

export type SumatifShares = Record<SumatifType, number>

export const SUMATIF_TYPES: SumatifType[] = [
  'DAILY',
  'ASSIGNMENT',
  'PRACTICAL',
  'MIDTERM',
]

export const SUMATIF_TYPE_LABELS: Record<SumatifType, string> = {
  DAILY: 'Harian',
  ASSIGNMENT: 'Tugas',
  PRACTICAL: 'Praktikum',
  MIDTERM: 'ASTS',
}

export const emptySumatifShares = (): SumatifShares => ({
  DAILY: 0,
  ASSIGNMENT: 0,
  PRACTICAL: 0,
  MIDTERM: 0,
})

export const sharesTotal = (shares: SumatifShares): number =>
  twoDecimals(SUMATIF_TYPES.reduce((sum, type) => sum + shares[type], 0))

export function toSumatifShares(rows: AssessmentWeight[]): SumatifShares {
  const shares = emptySumatifShares()
  const split = rows.some((row) => row.type !== 'DAILY' && row.type !== 'FINAL')
  if (!split) return shares
  const sumatif = rows
    .filter((row) => row.type !== 'FINAL')
    .reduce((sum, row) => sum + Number(row.weight), 0)
  if (sumatif <= 0) return shares
  for (const row of rows) {
    if (row.type === 'FINAL') continue
    shares[row.type] = twoDecimals((Number(row.weight) / sumatif) * 100)
  }
  return shares
}

export function toWeightRows(
  parts: PartWeights,
  shares: SumatifShares,
): AssessmentWeight[] {
  const final: AssessmentWeight = { type: 'FINAL', weight: parts.FINAL }
  if (sharesTotal(shares) === 0) {
    return [{ type: 'DAILY', weight: parts.SUMATIF }, final]
  }
  return [
    ...SUMATIF_TYPES.map((type) => ({
      type,
      weight: (shares[type] * parts.SUMATIF) / 100,
    })),
    final,
  ]
}
