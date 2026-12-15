import { AssessmentType } from '../../../generated/prisma/client.js'
import { toRdmValue } from '../../../rdm/domain/rdm-rules.js'

export interface ScoredAssessment {
  itemId: string
  name: string
  type: AssessmentType
  itemWeight: number
  maxScore: number
  score: number
  material?: string | null
}

export interface SubjectGradeInput {
  subjectId: string
  subjectCode: string | null
  subjectName: string
  passingScore: number
  typeWeights: Partial<Record<AssessmentType, number>>
  assessedItems?: AssessedItem[]
  assessments: ScoredAssessment[]
  manualScore?: number
}

export interface AssessedItem {
  id: string
  name: string
  type: AssessmentType
  maxScore: number
}

export interface FinalWeights {
  sumatif: number
  sas: number
}

export interface RdmParts {
  sumatif: number | null
  sas: number | null
  missingItemIds: string[]
}

export interface SubjectGradeRow {
  no: number
  subjectId: string
  code: string
  name: string
  score: string
  scoreValue: number
  passingScore: number
  predicate: string
  description: string
  isComplete: boolean
  competency: string | null
}

const PREDICATE_DESCRIPTIONS = {
  A: 'Sangat Baik',
  B: 'Baik',
  C: 'Cukup',
  D: 'Kurang',
} as const

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function predicateFor(
  score: number,
  passingScore: number,
): { predicate: keyof typeof PREDICATE_DESCRIPTIONS; isComplete: boolean } {
  const safePassingScore = Math.min(Math.max(passingScore, 0), 100)
  if (score < safePassingScore) return { predicate: 'D', isComplete: false }

  const interval = (100 - safePassingScore) / 3
  if (interval <= 0) return { predicate: 'A', isComplete: true }

  if (score < safePassingScore + interval)
    return { predicate: 'C', isComplete: true }
  if (score < safePassingScore + interval * 2)
    return { predicate: 'B', isComplete: true }
  return { predicate: 'A', isComplete: true }
}

export const roundHalfUp = (value: number): number =>
  Math.floor(Number(value.toFixed(6)) + 0.5)

const isSas = (type: AssessmentType): boolean => type === AssessmentType.FINAL

const TYPE_WEIGHT_MARKERS: AssessmentType[] = [
  AssessmentType.ASSIGNMENT,
  AssessmentType.PRACTICAL,
  AssessmentType.MIDTERM,
]

export const isTypeWeighted = (
  typeWeights: SubjectGradeInput['typeWeights'],
): boolean =>
  TYPE_WEIGHT_MARKERS.some((type) => typeWeights[type] !== undefined)

const SUMATIF_TYPE_ORDER: AssessmentType[] = [
  AssessmentType.DAILY,
  AssessmentType.ASSIGNMENT,
  AssessmentType.PRACTICAL,
  AssessmentType.MIDTERM,
]

export type SumatifLayout = 'item' | 'type' | 'combined'

export interface SumatifPlan<T> {
  layout: SumatifLayout
  groups: { type: AssessmentType | null; items: T[] }[]
}

export function sumatifPlanOf<T extends { type: AssessmentType }>(
  items: T[],
  typeWeights: SubjectGradeInput['typeWeights'],
): SumatifPlan<T> {
  const sumatifItems = items.filter((item) => !isSas(item.type))
  const perItem = (list: T[]): SumatifPlan<T> => ({
    layout: 'item',
    groups: list.map((item) => ({ type: item.type, items: [item] })),
  })
  if (!isTypeWeighted(typeWeights)) return perItem(sumatifItems)
  const byType = new Map<AssessmentType, T[]>()
  for (const item of sumatifItems) {
    if ((typeWeights[item.type] ?? 0) <= 0) continue
    byType.set(item.type, [...(byType.get(item.type) ?? []), item])
  }
  const types = [...byType.entries()]
    .sort(
      ([a], [b]) =>
        SUMATIF_TYPE_ORDER.indexOf(a) - SUMATIF_TYPE_ORDER.indexOf(b),
    )
    .map(([type, list]) => ({
      type,
      items: list,
      weight: typeWeights[type] ?? 0,
    }))
  const first = types.at(0)
  if (!first) return perItem([])
  if (
    types.every(
      (group) =>
        group.weight * first.items.length === first.weight * group.items.length,
    )
  ) {
    return perItem(
      sumatifItems.filter((item) => (typeWeights[item.type] ?? 0) > 0),
    )
  }
  if (types.every((group) => group.weight === first.weight)) {
    return {
      layout: 'type',
      groups: types.map(({ type, items: list }) => ({ type, items: list })),
    }
  }
  return {
    layout: 'combined',
    groups: [{ type: null, items: types.flatMap((group) => group.items) }],
  }
}

export function sumatifOf<T extends { type: AssessmentType }>(
  items: T[],
  valueOf: (item: T) => number,
  typeWeights: SubjectGradeInput['typeWeights'],
): number | null {
  const { layout, groups } = sumatifPlanOf(items, typeWeights)
  if (groups.length === 0) return null
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length
  const meanOf = (list: T[]) => mean(list.map(valueOf))
  if (layout !== 'combined') {
    return roundHalfUp(
      mean(groups.map((group) => roundHalfUp(meanOf(group.items)))),
    )
  }
  let weighted = 0
  let totalWeight = 0
  for (const type of new Set(groups[0].items.map((item) => item.type))) {
    const weight = typeWeights[type] ?? 0
    weighted +=
      meanOf(groups[0].items.filter((item) => item.type === type)) * weight
    totalWeight += weight
  }
  return roundHalfUp(weighted / totalWeight)
}

export const DEFAULT_FINAL_WEIGHTS: FinalWeights = { sumatif: 60, sas: 40 }

export function finalWeightsOf(
  typeWeights: SubjectGradeInput['typeWeights'],
): FinalWeights {
  let sumatif = 0
  let sas = 0
  for (const [type, weight] of Object.entries(typeWeights)) {
    if (isSas(type as AssessmentType)) sas += weight ?? 0
    else sumatif += weight ?? 0
  }
  return sumatif + sas > 0 ? { sumatif, sas } : { ...DEFAULT_FINAL_WEIGHTS }
}

function assessedItemsOf(input: SubjectGradeInput): AssessedItem[] {
  const byId = new Map<string, AssessedItem>(
    (input.assessedItems ?? []).map((item) => [item.id, item]),
  )
  for (const assessment of input.assessments) {
    if (byId.has(assessment.itemId)) continue
    byId.set(assessment.itemId, {
      id: assessment.itemId,
      name: assessment.name,
      type: assessment.type,
      maxScore: assessment.maxScore,
    })
  }
  return [...byId.values()]
}

export const toRdmItemValue = (
  score: number | null,
  maxScore: number,
): number => (score === null ? 0 : toRdmValue(score, maxScore))

export function rdmParts(input: SubjectGradeInput): RdmParts {
  const scored = new Map(input.assessments.map((row) => [row.itemId, row]))
  const items = assessedItemsOf(input).filter((item) => item.maxScore > 0)
  const valueOf = (item: AssessedItem): number => {
    const row = scored.get(item.id)
    return row ? toRdmValue(row.score, item.maxScore) : 0
  }
  const averageOf = (list: AssessedItem[]): number | null =>
    list.length === 0
      ? null
      : roundHalfUp(
          list.reduce((sum, item) => sum + valueOf(item), 0) / list.length,
        )
  return {
    sumatif: sumatifOf(items, valueOf, input.typeWeights),
    sas: averageOf(items.filter((item) => isSas(item.type))),
    missingItemIds: items
      .filter((item) => !scored.has(item.id))
      .map((item) => item.id),
  }
}

export function calculateSubjectScore(input: SubjectGradeInput): number | null {
  if (input.manualScore !== undefined) return roundHalfUp(input.manualScore)
  const { sumatif, sas } = rdmParts(input)
  const weights = finalWeightsOf(input.typeWeights)
  const sumatifWeight = sumatif === null ? 0 : weights.sumatif
  const sasWeight = sas === null ? 0 : weights.sas
  const total = sumatifWeight + sasWeight
  if (total <= 0) return null
  return roundHalfUp(
    ((sumatif ?? 0) * sumatifWeight + (sas ?? 0) * sasWeight) / total,
  )
}

const MASTERY_BANDS: [number, string][] = [
  [80, 'sangat baik'],
  [70, 'baik'],
  [60, 'cukup'],
]

function masteryLabel(score: number): string {
  return MASTERY_BANDS.find(([min]) => score >= min)?.[1] ?? 'perlu bimbingan'
}

const MAX_COMPETENCY_ITEMS = 3

const isExamAssessment = (type: AssessmentType): boolean =>
  type === AssessmentType.MIDTERM || type === AssessmentType.FINAL

function joinCompetencyList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} dan ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`
}

function competencyText(
  subject: SubjectGradeInput,
  scoreValue: number,
): string | null {
  const fromMaterial = subject.assessments
    .filter((a) => a.material?.trim() && a.maxScore > 0)
    .map((a) => ({
      text: a.material!.trim(),
      percent: (a.score / a.maxScore) * 100,
    }))
  const rated = (
    fromMaterial.length > 0
      ? fromMaterial
      : subject.assessments
          .filter(
            (a) =>
              !isExamAssessment(a.type) && a.name?.trim() && a.maxScore > 0,
          )
          .map((a) => ({
            text: a.name.trim(),
            percent: (a.score / a.maxScore) * 100,
          }))
  ).sort((a, b) => b.percent - a.percent)
  const unique: { text: string; percent: number }[] = []
  const seen = new Set<string>()
  for (const entry of rated) {
    const key = entry.text.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(entry)
  }
  if (unique.length === 0) return null
  const passed = unique.filter((entry) => entry.percent >= subject.passingScore)
  const strong = (
    passed.length > 0 ? passed.slice(0, MAX_COMPETENCY_ITEMS) : [unique[0]]
  ).map((entry) => entry.text)
  const weak = (
    passed.length > 0
      ? unique.filter((entry) => entry.percent < subject.passingScore)
      : unique.slice(1)
  )
    .slice(-MAX_COMPETENCY_ITEMS)
    .reverse()
    .map((entry) => entry.text)
  const head = `Menunjukkan penguasaan yang ${masteryLabel(scoreValue)} dalam ${joinCompetencyList(strong)}`
  return weak.length > 0
    ? `${head}, perlu ditingkatkan dalam ${joinCompetencyList(weak)}`
    : head
}

export function calculateSubjectGrades(
  subjects: SubjectGradeInput[],
): SubjectGradeRow[] {
  const rows: SubjectGradeRow[] = []

  for (const subject of subjects) {
    const raw = calculateSubjectScore(subject)
    if (raw === null) continue

    const scoreValue = raw
    const { predicate, isComplete } = predicateFor(
      scoreValue,
      subject.passingScore,
    )

    rows.push({
      no: rows.length + 1,
      subjectId: subject.subjectId,
      code: subject.subjectCode ?? '',
      name: subject.subjectName,
      score: String(scoreValue),
      scoreValue,
      passingScore: subject.passingScore,
      predicate,
      description: PREDICATE_DESCRIPTIONS[predicate],
      isComplete,
      competency: competencyText(subject, scoreValue),
    })
  }

  return rows
}

export function classAverages(
  students: { subjectId: string; scoreValue: number }[][],
): (number | null)[] {
  const subjectCount = new Set(
    students.flatMap((rows) => rows.map((row) => row.subjectId)),
  ).size
  return students.map((rows) =>
    rows.length === 0
      ? null
      : round2(
          rows.reduce((sum, row) => sum + row.scoreValue, 0) / subjectCount,
        ),
  )
}

export function calculateTotalAverage(rows: SubjectGradeRow[]): number | null {
  if (rows.length === 0) return null
  const total = rows.reduce((sum, row) => sum + row.scoreValue, 0)
  return round2(total / rows.length)
}
