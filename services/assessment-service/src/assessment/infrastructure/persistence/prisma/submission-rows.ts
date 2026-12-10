import type { TeachingAssignmentDetail } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { ReportCardScoreRow } from '../../../domain/repositories/student-score.repository.js'
import type {
  ScoreSubmission,
  SubmittedScoreRow,
} from '../../../domain/repositories/score-submission.repository.js'

export function toSubmittedRows(
  live: ReportCardScoreRow[],
): SubmittedScoreRow[] {
  return live.map((row) => ({
    enrollmentId: row.enrollmentId,
    assessmentItemId: row.assessmentItemId,
    score: row.score,
    originalScore: row.originalScore ?? null,
    adjusted: row.adjusted ?? false,
    note: row.note ?? null,
    item: {
      name: row.assessmentItem.name,
      type: row.assessmentItem.type,
      weight: row.assessmentItem.weight ?? 1,
      maxScore: row.assessmentItem.maxScore ?? 100,
      isFinalOverride: row.assessmentItem.isFinalOverride ?? false,
      material: row.assessmentItem.material ?? null,
    },
  }))
}

export function toReportCardRows(
  submission: ScoreSubmission,
  enrollmentId: string,
  assignment: TeachingAssignmentDetail,
): ReportCardScoreRow[] {
  const assessedItems = [
    ...new Map(
      submission.rows
        .filter((row) => row.score !== null && !row.item.isFinalOverride)
        .map((row) => [
          row.assessmentItemId,
          {
            id: row.assessmentItemId,
            name: row.item.name,
            type: row.item.type,
            maxScore: row.item.maxScore,
          },
        ]),
    ).values(),
  ]
  return submission.rows
    .filter((row) => row.enrollmentId === enrollmentId)
    .map((row) => ({
      id: `${submission.id}:${row.enrollmentId}:${row.assessmentItemId}`,
      enrollmentId: row.enrollmentId,
      assessmentItemId: row.assessmentItemId,
      score: row.score,
      originalScore: row.originalScore,
      adjusted: row.adjusted,
      note: row.note,
      assessmentItem: {
        id: row.assessmentItemId,
        name: row.item.name,
        type: row.item.type,
        weight: row.item.weight,
        maxScore: row.item.maxScore,
        isFinalOverride: row.item.isFinalOverride,
        material: row.item.material,
        teachingAssignment: {
          id: assignment.id,
          passingScore: assignment.passingScore,
          subject: {
            id: assignment.subjectId,
            name: assignment.subjectName,
            code: assignment.subjectCode,
          },
          classroom: {
            gradeId: assignment.classroomGradeId,
            academicYearId: assignment.classroomAcademicYearId,
          },
          assessmentWeights: submission.weights,
          assessedItems,
        },
      },
    }))
}
