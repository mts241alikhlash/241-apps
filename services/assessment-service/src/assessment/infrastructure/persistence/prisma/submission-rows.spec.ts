import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import type { ReportCardScoreRow } from '../../../domain/repositories/student-score.repository.js'
import type { TeachingAssignmentDetail } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { toReportCardRows, toSubmittedRows } from './submission-rows.js'

const assignment = {
  id: 'ta-1',
  subjectId: 'ski',
  subjectName: 'SKI',
  subjectCode: 'SKI',
  passingScore: 75,
  classroomGradeId: 'g7',
  classroomAcademicYearId: 'ay',
} as TeachingAssignmentDetail

const weights = [
  { type: AssessmentType.DAILY, weight: 60 },
  { type: AssessmentType.FINAL, weight: 40 },
]

const live = (
  enrollmentId: string,
  itemId: string,
  type: AssessmentType,
  score: number | null,
): ReportCardScoreRow => ({
  id: `s-${enrollmentId}-${itemId}`,
  enrollmentId,
  assessmentItemId: itemId,
  score,
  originalScore: score,
  adjusted: false,
  note: null,
  assessmentItem: {
    id: itemId,
    name: itemId.toUpperCase(),
    type,
    weight: 1,
    maxScore: 100,
    isFinalOverride: false,
    material: null,
    teachingAssignment: {
      id: 'ta-1',
      passingScore: 75,
      subject: { id: 'ski', name: 'SKI', code: 'SKI' },
      classroom: { gradeId: 'g7', academicYearId: 'ay' },
      assessmentWeights: weights,
      assessedTypes: [AssessmentType.DAILY, AssessmentType.FINAL],
    },
  },
})

const submission = (rows: ReportCardScoreRow[]) => ({
  id: 'sub-1',
  teachingAssignmentId: 'ta-1',
  submittedById: 'u1',
  submittedAt: new Date('2026-12-06T03:00:00Z'),
  weights,
  rows: toSubmittedRows(rows),
})

const withoutId = ({ id: _id, ...row }: ReportCardScoreRow) => row

describe('submission rows', () => {
  it('round-trips live rows through a submission unchanged', () => {
    const rows = [
      live('e1', 'uh1', AssessmentType.DAILY, 80),
      live('e1', 'asas', AssessmentType.FINAL, 70),
      live('e2', 'uh1', AssessmentType.DAILY, 90),
    ]

    const back = toReportCardRows(submission(rows), 'e1', assignment)

    expect(back.map(withoutId)).toEqual(rows.slice(0, 2).map(withoutId))
  })

  it('keeps only the asked enrollment', () => {
    const rows = [
      live('e1', 'uh1', AssessmentType.DAILY, 80),
      live('e2', 'uh1', AssessmentType.DAILY, 90),
    ]

    expect(toReportCardRows(submission(rows), 'e3', assignment)).toEqual([])
  })

  it("derives assessed types from every enrollment's scored rows", () => {
    const rows = [
      live('e1', 'uh1', AssessmentType.DAILY, 80),
      live('e1', 'asas', AssessmentType.FINAL, null),
      live('e2', 'asas', AssessmentType.FINAL, 70),
    ]

    const [row] = toReportCardRows(submission(rows), 'e1', assignment)

    expect(row.assessmentItem.teachingAssignment.assessedTypes).toEqual([
      AssessmentType.DAILY,
      AssessmentType.FINAL,
    ])
  })
})
