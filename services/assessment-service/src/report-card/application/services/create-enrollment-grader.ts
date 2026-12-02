import type { ReportCardScoreRow } from '../../../assessment/domain/repositories/student-score.repository.js'
import type {
  IAcademicLookupPort,
  PassingScoreQuery,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import {
  calculateSubjectGrades,
  type SubjectGradeRow,
} from './calculate-subject-grades.js'
import {
  groupScoresBySubject,
  type PassingScoreResolver,
} from './group-scores-by-subject.js'

const keyOf = (query: PassingScoreQuery) =>
  `${query.gradeId}:${query.academicYearId}:${query.subjectId}`

export function createPassingScoreResolver(
  academic: IAcademicLookupPort,
  defaultPassingScore: number,
): (scores: ReportCardScoreRow[]) => Promise<PassingScoreResolver> {
  const curriculum = new Map<string, number | null>()

  return async (scores) => {
    const missing = new Map<string, PassingScoreQuery>()
    for (const row of scores) {
      const assignment = row.assessmentItem.teachingAssignment
      if (
        assignment.passingScore !== null &&
        assignment.passingScore !== undefined
      )
        continue
      const query: PassingScoreQuery = {
        gradeId: assignment.classroom.gradeId,
        academicYearId: assignment.classroom.academicYearId,
        subjectId: assignment.subject.id,
      }
      if (!curriculum.has(keyOf(query))) missing.set(keyOf(query), query)
    }

    if (missing.size > 0) {
      const resolved = await academic.findPassingScores([...missing.values()])
      for (const key of missing.keys()) curriculum.set(key, null)
      for (const row of resolved) curriculum.set(keyOf(row), row.passingScore)
    }

    return (assignment, subjectId) =>
      assignment.passingScore ??
      curriculum.get(
        keyOf({
          gradeId: assignment.classroom.gradeId,
          academicYearId: assignment.classroom.academicYearId,
          subjectId,
        }),
      ) ??
      defaultPassingScore
  }
}

export function createEnrollmentGrader(
  academic: IAcademicLookupPort,
  defaultPassingScore: number,
): (scores: ReportCardScoreRow[]) => Promise<SubjectGradeRow[]> {
  const resolverFor = createPassingScoreResolver(academic, defaultPassingScore)
  return async (scores) =>
    calculateSubjectGrades(
      groupScoresBySubject(scores, await resolverFor(scores)),
    )
}
