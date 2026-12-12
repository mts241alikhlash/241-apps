import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import type {
  ScoreSubmission,
  SubmittedScoreRow,
} from '../../assessment/domain/repositories/score-submission.repository.js'
import { snapshotToRdmInput } from './snapshot-to-rdm-input.js'

const row = (
  enrollmentId: string,
  assessmentItemId: string,
  name: string,
  type: AssessmentType,
  score: number | null,
): SubmittedScoreRow => ({
  enrollmentId,
  assessmentItemId,
  score,
  originalScore: score,
  adjusted: false,
  note: null,
  item: {
    name,
    type,
    weight: 1,
    maxScore: 100,
    isFinalOverride: false,
    material: name === 'Literasi Digital' ? 'LD' : null,
  },
})

const snapshot: ScoreSubmission = {
  id: 's1',
  teachingAssignmentId: 'ta',
  submittedById: 'u1',
  submittedAt: new Date('2026-12-11T06:48:29Z'),
  weights: [
    { type: AssessmentType.DAILY, weight: 60 },
    { type: AssessmentType.FINAL, weight: 40 },
  ],
  rows: [
    row('e1', 'lit', 'Literasi Digital', AssessmentType.DAILY, 90),
    row('e2', 'lit', 'Literasi Digital', AssessmentType.DAILY, 70),
    row('e1', 'asas', 'ASAS', AssessmentType.FINAL, 76.25),
  ],
}

describe('snapshotToRdmInput', () => {
  it('takes scores and weights from the snapshot, not live', () => {
    const result = snapshotToRdmInput(snapshot, [{ id: 'lit', kktp: 72 }])
    expect(result.items).toEqual([
      {
        id: 'lit',
        name: 'Literasi Digital',
        type: AssessmentType.DAILY,
        maxScore: 100,
        material: 'LD',
        kktp: 72,
      },
      {
        id: 'asas',
        name: 'ASAS',
        type: AssessmentType.FINAL,
        maxScore: 100,
        material: null,
        kktp: null,
      },
    ])
    expect(result.scoreMap.get('lit')).toEqual(
      new Map([
        ['e1', 90],
        ['e2', 70],
      ]),
    )
    expect(result.scoreMap.get('asas')).toEqual(new Map([['e1', 76.25]]))
    expect(result.typeWeights).toEqual({ DAILY: 60, FINAL: 40 })
  })
})
