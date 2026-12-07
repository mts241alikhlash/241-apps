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
    daily: 80,
    assignment: null,
    practical: null,
    midterm: 70,
    final: 90,
    score: 82.5,
    predicate: 'B',
    isComplete: true,
    manualScore: null,
    calculatedScore: 82.5,
    typeWeights: { DAILY: 40, ASSIGNMENT: 0, MIDTERM: 30, FINAL: 30 },
    missingTypes: [],
    items: [],
    ...overrides,
  }
}

function subject(students: FinalScoreStudent[]): FinalScoreSubject {
  return {
    subjectId: 's',
    name: 'Fiqih',
    code: 'FQH',
    passingScore: 75,
    canEditManual: false,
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
  it('prints one subject with only the weighted score types, students by name', () => {
    const html = buildFinalScoreHtml(
      header,
      subject([
        student({ studentName: 'Zaid', studentNis: '2' }),
        student({ studentName: 'Ahmad', studentNis: '1' }),
      ]),
    )

    expect(html).toContain('Fiqih')
    expect(html).toContain('VII-A')
    expect(html).toContain('<th>Harian</th><th>ASTS</th><th>ASAS</th>')
    expect(html).not.toContain('<th>Tugas</th>')
    expect(html.indexOf('Ahmad')).toBeLessThan(html.indexOf('Zaid'))
    expect(html).toContain('82,5')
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
