import { AssessmentType } from '../../../generated/prisma/client.js'

export interface ScoredAssessment {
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
  assessedTypes?: AssessmentType[]
  assessments: ScoredAssessment[]
  manualScore?: number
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

function scoreForType(assessments: ScoredAssessment[]): number | null {
  let weighted = 0
  let totalWeight = 0

  for (const assessment of assessments) {
    if (assessment.maxScore <= 0 || assessment.itemWeight <= 0) continue
    const percentage = (assessment.score / assessment.maxScore) * 100
    weighted += percentage * assessment.itemWeight
    totalWeight += assessment.itemWeight
  }

  return totalWeight > 0 ? weighted / totalWeight : null
}

export function scoresByType(
  input: SubjectGradeInput,
): Partial<Record<AssessmentType, number>> {
  const byType = new Map<AssessmentType, ScoredAssessment[]>()
  for (const assessment of input.assessments) {
    const bucket = byType.get(assessment.type)
    if (bucket) bucket.push(assessment)
    else byType.set(assessment.type, [assessment])
  }
  const result: Partial<Record<AssessmentType, number>> = {}
  for (const [type, assessments] of byType) {
    const score = scoreForType(assessments)
    if (score !== null) result[type] = round2(score)
  }
  return result
}

export function calculateSubjectScore(input: SubjectGradeInput): number | null {
  if (input.manualScore !== undefined) return input.manualScore
  const byType = new Map<AssessmentType, ScoredAssessment[]>()
  for (const assessment of input.assessments) {
    const bucket = byType.get(assessment.type)
    if (bucket) bucket.push(assessment)
    else byType.set(assessment.type, [assessment])
  }

  const hasWeights = Object.keys(input.typeWeights).length > 0

  let weighted = 0
  let totalWeight = 0

  for (const [type, assessments] of byType) {
    const typeWeight = hasWeights ? (input.typeWeights[type] ?? 0) : 1
    if (typeWeight <= 0) continue

    const typeScore = scoreForType(assessments)
    if (typeScore === null) continue

    weighted += typeScore * typeWeight
    totalWeight += typeWeight
  }

  if (totalWeight > 0 && hasWeights) {
    for (const type of missingTypes(input)) {
      totalWeight += input.typeWeights[type] ?? 0
    }
  }

  return totalWeight > 0 ? weighted / totalWeight : null
}

export function missingTypes(input: SubjectGradeInput): AssessmentType[] {
  if (Object.keys(input.typeWeights).length === 0) return []
  const scored = new Set(
    input.assessments
      .filter((item) => item.maxScore > 0 && item.itemWeight > 0)
      .map((item) => item.type),
  )
  return (input.assessedTypes ?? []).filter(
    (type) => (input.typeWeights[type] ?? 0) > 0 && !scored.has(type),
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

function competencyText(
  subject: SubjectGradeInput,
  scoreValue: number,
): string | null {
  const rated = subject.assessments
    .filter((a) => a.material?.trim() && a.maxScore > 0)
    .map((a) => ({
      text: a.material!.trim(),
      percent: (a.score / a.maxScore) * 100,
    }))
    .sort((a, b) => b.percent - a.percent)
  if (rated.length === 0) return null
  const best = rated[0]
  const worst = rated[rated.length - 1]
  const head = `Menunjukkan penguasaan yang ${masteryLabel(scoreValue)} dalam ${best.text}`
  return worst.text !== best.text && worst.percent < subject.passingScore
    ? `${head}, perlu ditingkatkan dalam ${worst.text}`
    : head
}

export function calculateSubjectGrades(
  subjects: SubjectGradeInput[],
): SubjectGradeRow[] {
  const rows: SubjectGradeRow[] = []

  for (const subject of subjects) {
    const raw = calculateSubjectScore(subject)
    if (raw === null) continue

    const scoreValue = round2(raw)
    const { predicate, isComplete } = predicateFor(
      scoreValue,
      subject.passingScore,
    )

    rows.push({
      no: rows.length + 1,
      subjectId: subject.subjectId,
      code: subject.subjectCode ?? '',
      name: subject.subjectName,
      score: scoreValue.toFixed(2),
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

export function calculateTotalAverage(rows: SubjectGradeRow[]): number | null {
  if (rows.length === 0) return null
  const total = rows.reduce((sum, row) => sum + row.scoreValue, 0)
  return round2(total / rows.length)
}
