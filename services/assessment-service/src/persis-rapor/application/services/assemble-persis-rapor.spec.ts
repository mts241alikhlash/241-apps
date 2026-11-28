import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
} from '../../constants/persis-rapor.constants.js'
import type {
  PersisRaporSettings,
  PersisRaporStudentInput,
} from '../../domain/persis-rapor.types.js'
import {
  assemblePersisRapor,
  type AssembleContext,
} from './assemble-persis-rapor.js'
import { emptyHomeroomRecordValues } from '../../../homeroom/domain/homeroom-record.types.js'

const settings: PersisRaporSettings = {
  schoolAddress: 'Jl. Contoh No. 1',
  principalName: 'Mudir Contoh',
  principalNiat: '001',
  homeroomName: null,
  homeroomNiat: null,
  subjectScale: DEFAULT_SUBJECT_SCALE,
  conductScale: DEFAULT_CONDUCT_SCALE,
}

const context: AssembleContext = {
  className: 'VII (Tujuh)',
  semesterLabel: '1 (Ganjil)',
  academicYearName: '2026/2027',
  isEvenSemester: false,
  layouts: new Map([
    ['mtk', { groupCode: 'NATURAL_SCIENCES', parentLabel: null, sortOrder: 1 }],
  ]),
  settings,
}

function student(
  enrollmentId: string,
  scores: [string, number][],
  extra: Partial<PersisRaporStudentInput['record']> = {},
): PersisRaporStudentInput {
  return {
    enrollmentId,
    studentName: enrollmentId,
    studentNis: `NIS-${enrollmentId}`,
    subjects: scores.map(([subjectId, scoreValue]) => ({
      subjectId,
      name: subjectId,
      code: null,
      scoreValue,
    })),
    absence: { sickDays: 1, excusedDays: 0, absentDays: 2 },
    record: { ...emptyHomeroomRecordValues(), ...extra },
  }
}

describe('assemblePersisRapor', () => {
  it('computes total, average, class average and dense rank per student', () => {
    const printed = assemblePersisRapor(
      [
        student('ali', [
          ['mtk', 80],
          ['ipa', 90],
        ]),
        student('budi', [
          ['mtk', 90],
          ['ipa', 90],
        ]),
        student('cici', [['mtk', 70]]),
      ],
      context,
    )

    const ali = printed[0]
    expect(ali.total).toBe(170)
    expect(ali.average).toBe(85)
    expect(ali.rank).toBe(2)
    expect(printed[1].rank).toBe(1)
    expect(printed[2].rank).toBe(3)
    expect(ali.classSize).toBe(3)
    const mtk = ali.groups[0].entries[0].subject
    expect(mtk.classAverage).toBe(80)
    expect(mtk.letter).toBe('B')
    expect(mtk.words).toBe('delapan puluh')
  })

  it('leaves the promotion line out outside the even semester', () => {
    const [odd] = assemblePersisRapor(
      [
        student('ali', [['mtk', 80]], {
          promotionStatus: 'PROMOTED',
          promotionTarget: 'VIII',
        }),
      ],
      context,
    )
    const [even] = assemblePersisRapor(
      [
        student('ali', [['mtk', 80]], {
          promotionStatus: 'PROMOTED',
          promotionTarget: 'VIII',
        }),
      ],
      { ...context, isEvenSemester: true },
    )

    expect(odd.promotion).toBeNull()
    expect(even.promotion).toBe('Naik ke kelas VIII')
  })

  it('prints extracurricular score with the conduct scale and keeps letters as given', () => {
    const [printed] = assemblePersisRapor(
      [
        student('ali', [['mtk', 80]], {
          extracurriculars: [
            { name: 'Pramuka', score: 88, grade: null },
            { name: 'Silat', score: null, grade: 'C' },
          ],
        }),
      ],
      context,
    )

    expect(printed.extracurriculars).toEqual([
      { name: 'Pramuka', predicate: 'Baik Sekali' },
      { name: 'Silat', predicate: 'C' },
    ])
  })
})
