import type { ReportCardScoreRow } from '../../../assessment/domain/repositories/student-score.repository.js'
import type { SubjectGradeInput } from './calculate-subject-grades.js'

export type PassingScoreResolver = (
  teachingAssignment: ReportCardScoreRow['assessmentItem']['teachingAssignment'],
  subjectId: string,
) => number

export function groupScoresBySubject(
  scores: ReportCardScoreRow[],
  passingScoreOf: PassingScoreResolver,
): SubjectGradeInput[] {
  const bySubject = new Map<string, SubjectGradeInput>()

  for (const row of scores) {
    if (row.score === null || row.score === undefined) continue

    const item = row.assessmentItem
    const assignment = item.teachingAssignment
    const subject = assignment.subject

    let entry = bySubject.get(subject.id)
    if (!entry) {
      const typeWeights: SubjectGradeInput['typeWeights'] = {}
      for (const weight of assignment.assessmentWeights) {
        typeWeights[weight.type] = weight.weight
      }

      entry = {
        subjectId: subject.id,
        subjectCode: subject.code ?? null,
        subjectName: subject.name,
        passingScore: passingScoreOf(assignment, subject.id),
        typeWeights,
        assessedItems: [...(assignment.assessedItems ?? [])],
        assessments: [],
      }
      bySubject.set(subject.id, entry)
    }

    if (item.isFinalOverride) {
      entry.manualScore = (row.score / (item.maxScore ?? 100)) * 100
      continue
    }

    entry.assessments.push({
      itemId: item.id,
      name: item.name,
      type: item.type,
      itemWeight: item.weight ?? 1,
      maxScore: item.maxScore ?? 100,
      score: row.score,
      material: item.material ?? null,
    })
  }

  return [...bySubject.values()]
}
