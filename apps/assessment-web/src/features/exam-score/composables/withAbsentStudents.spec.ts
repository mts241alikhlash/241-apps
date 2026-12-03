import { describe, expect, it } from 'vitest'
import { withAbsentStudents } from './withAbsentStudents'
import type { ExamScore } from '../types'

const scored: ExamScore = {
  id: 'e1',
  examSessionId: 'x1',
  studentId: 'st1',
  studentName: 'Ahmad Fauzi',
  studentNis: '2024001',
  studentGender: 'MALE',
  subjectId: 'math',
  gradeId: 'g7',
  classroomId: 'c1',
  classroomName: 'VII A',
  semesterId: 'sem',
  examTitle: 'UTS Matematika',
  eventId: null,
  eventName: null,
  examType: 'FINAL',
  rawScore: 8,
  maxScore: 10,
  score: 80,
  gradedAt: '2026-11-03T02:00:00.000Z',
}

describe('withAbsentStudents', () => {
  it('adds every enrolled student without a score as a zero row', () => {
    const rows = withAbsentStudents(
      [scored],
      [
        { id: 'st1', nis: '2024001', nisn: '1' },
        {
          id: 'st2',
          nis: '2024002',
          nisn: '2',
          user: { profile: { name: 'Siti', gender: 'FEMALE' } },
        },
      ],
    )

    expect(rows).toHaveLength(2)
    expect(rows[1]).toMatchObject({
      studentId: 'st2',
      studentName: 'Siti',
      studentNis: '2024002',
      studentGender: 'FEMALE',
      subjectId: 'math',
      rawScore: 0,
      maxScore: 10,
      score: 0,
      absent: true,
    })
  })

  it('adds nobody when the subject has no score to copy the exam from', () => {
    expect(
      withAbsentStudents([], [{ id: 'st2', nis: '2024002', nisn: '2' }]),
    ).toEqual([])
  })
})
