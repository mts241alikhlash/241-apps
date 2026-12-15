import { describe, expect, it } from 'vitest'
import type {
  FinalScoreStudent,
  FinalScoreSubject,
} from '../use-cases/final-scores/final-scores.use-case.js'
import { KOP_SURAT } from '../../../shared/print/kop-surat.js'
import { buildFinalScoreHtml } from './final-score-template.js'

function student(overrides: Partial<FinalScoreStudent>): FinalScoreStudent {
  return {
    enrollmentId: 'e',
    studentName: 'Siswa',
    studentNis: '1',
    studentNisn: null,
    studentGender: null,
    studentBirthPlace: null,
    studentBirthDate: null,
    sumatif: 75,
    sas: 90,
    score: 81,
    predicate: 'B',
    isComplete: true,
    competency: null,
    manualScore: null,
    calculatedScore: 81,
    weights: { sumatif: 60, sas: 40 },
    items: [],
    ...overrides,
  }
}

function subject(students: FinalScoreStudent[]): FinalScoreSubject {
  return {
    subjectId: 's',
    name: 'Fiqih',
    code: 'FQH',
    teacherName: null,
    passingScore: 75,
    canEditManual: false,
    teachingAssignmentId: null,
    submission: null,
    hasUnsentChanges: false,
    students,
  }
}

const header = {
  className: 'VII-A',
  semesterName: 'Ganjil',
  academicYearName: '2026/2027',
}

describe('buildFinalScoreHtml', () => {
  it('prints one subject with Rerata Sumatif and ASAS, students by name', () => {
    const html = buildFinalScoreHtml(
      header,
      subject([
        student({ studentName: 'Zaid', studentNis: '2' }),
        student({ studentName: 'Ahmad', studentNis: '1' }),
      ]),
    )

    expect(html).toContain('Fiqih')
    expect(html).toContain('VII-A')
    expect(html).toContain('<th>Rerata Sumatif</th><th>ASAS</th>')
    expect(html).not.toContain('<th>Harian</th>')
    expect(html.indexOf('Ahmad')).toBeLessThan(html.indexOf('Zaid'))
    expect(html).toContain('>81<')
    expect(html).not.toContain('Nilai akhir diubah')
  })

  it('marks a manual final score and escapes names', () => {
    const html = buildFinalScoreHtml(
      header,
      subject([
        student({ studentName: '<b>Ali</b>', manualScore: 75, score: 75 }),
      ]),
    )

    expect(html).toContain('75*')
    expect(html).toContain('* Nilai akhir diubah.')
    expect(html).toContain('&lt;b&gt;Ali&lt;/b&gt;')
  })

  it('opens with the madrasah letterhead', () => {
    const html = buildFinalScoreHtml(header, subject([student({})]))

    expect(KOP_SURAT.startsWith('data:image/jpeg;base64,')).toBe(true)
    expect(html.indexOf(`src="${KOP_SURAT}"`)).toBeGreaterThanOrEqual(0)
    expect(html.indexOf(`src="${KOP_SURAT}"`)).toBeLessThan(
      html.indexOf('<h1>NILAI AKHIR</h1>'),
    )
  })
})
