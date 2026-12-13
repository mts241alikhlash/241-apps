import type { ScoreSubmission } from '../../assessment/domain/repositories/score-submission.repository.js'
import type { SubjectGradeInput } from '../../report-card/application/services/calculate-subject-grades.js'
import type { RdmPlanItem } from './plan-rdm-sheets.js'

export interface SnapshotRdmInput {
  items: RdmPlanItem[]
  scoreMap: Map<string, Map<string, number | null>>
  typeWeights: SubjectGradeInput['typeWeights']
}

export function snapshotToRdmInput(
  snapshot: ScoreSubmission,
  liveItems: { id: string; kktp: number | null }[],
): SnapshotRdmInput {
  const kktpById = new Map(liveItems.map((item) => [item.id, item.kktp]))
  const items = new Map<string, RdmPlanItem>()
  const scoreMap = new Map<string, Map<string, number | null>>()
  for (const row of snapshot.rows) {
    if (row.item.isFinalOverride) continue
    if (!items.has(row.assessmentItemId)) {
      items.set(row.assessmentItemId, {
        id: row.assessmentItemId,
        name: row.item.name,
        type: row.item.type,
        maxScore: row.item.maxScore,
        material: row.item.material,
        kktp: kktpById.get(row.assessmentItemId) ?? null,
      })
    }
    const scores =
      scoreMap.get(row.assessmentItemId) ?? new Map<string, number | null>()
    scores.set(row.enrollmentId, row.score)
    scoreMap.set(row.assessmentItemId, scores)
  }
  const typeWeights: SubjectGradeInput['typeWeights'] = {}
  for (const { type, weight } of snapshot.weights) {
    typeWeights[type as keyof SubjectGradeInput['typeWeights']] = weight
  }
  return { items: [...items.values()], scoreMap, typeWeights }
}
