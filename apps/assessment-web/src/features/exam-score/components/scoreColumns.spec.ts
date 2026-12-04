import { describe, expect, it } from 'vitest'
import { buildScoreColumns } from './scoreColumns'
import type { ExamScore } from '../types'

const row: ExamScore = {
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
  examType: null,
  rawScore: 8,
  maxScore: 10.5,
  score: 76.19,
  gradedAt: '2026-11-03T02:00:00.000Z',
}

const columns = buildScoreColumns({
  nisn: (score) => (score.studentId === 'st1' ? '0091234567' : '-'),
})

const cell = (id: string, value: ExamScore) =>
  (
    columns.find((column) => column.id === id)!.cell as (ctx: {
      row: { original: ExamScore }
    }) => string
  )({ row: { original: value } })

describe('buildScoreColumns', () => {
  it('shows the student name, nis and nisn in their own columns', () => {
    expect(cell('name', row)).toBe('Ahmad Fauzi')
    expect(cell('nis', row)).toBe('2024001')
    expect(cell('nisn', row)).toBe('0091234567')
    expect(cell('nisn', { ...row, studentId: 'other' })).toBe('-')
  })

  it('shows L or P for the gender, else a dash', () => {
    expect(cell('gender', row)).toBe('L')
    expect(cell('gender', { ...row, studentGender: 'FEMALE' })).toBe('P')
    expect(cell('gender', { ...row, studentGender: null })).toBe('-')
  })

  it('lists No, Nama Siswa, NIS, NISN, L/P, Poin, Nilai and Keterangan in order', () => {
    expect(columns.map((column) => column.id)).toEqual([
      'no',
      'name',
      'nis',
      'nisn',
      'gender',
      'raw',
      'score',
      'status',
    ])
  })

  it('shows the points and the percentage with at most two decimals', () => {
    expect(cell('raw', row)).toBe('8 / 10.5')
    expect(cell('score', row)).toBe('76,19')
    expect(cell('score', { ...row, score: 80 })).toBe('80')
  })

  it('tells a sent score from a student who has none yet', () => {
    expect(cell('status', row)).toBe('Terkirim')
    expect(cell('status', { ...row, absent: true })).toBe('Belum ada nilai')
  })

  it('shows a changed score with its mark and tells it apart', () => {
    const changed = { ...row, adjustedScore: 85 }
    const meta = columns.find((column) => column.id === 'score')!.meta as {
      mobileValue: (value: ExamScore) => string
    }

    expect(cell('score', changed)).toMatchObject({
      props: { score: '85', original: '76,19' },
    })
    expect(meta.mobileValue(changed)).toBe('85 (diubah)')
    expect(cell('status', changed)).toBe('Nilai diubah')
  })
})
