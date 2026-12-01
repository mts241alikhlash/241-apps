import { DEFAULT_CONDUCT_SCALE } from '../../constants/rapor-format.constants.js'
import type {
  RaporFormatSettings,
  RaporStudentInput,
} from '../../domain/rapor-format.types.js'
import { assembleRapor, type AssembleContext } from './assemble-rapor.js'
import { emptyHomeroomRecordValues } from '../../../homeroom/domain/homeroom-record.types.js'

const settings: RaporFormatSettings = {
  printPlace: 'Bandung',
  printDate: '2026-12-19',
  conductScale: DEFAULT_CONDUCT_SCALE,
}

const context: AssembleContext = {
  className: 'VII (Tujuh)',
  semesterLabel: '1 (Ganjil)',
  academicYearName: '2026/2027',
  isEvenSemester: false,
  layouts: new Map([['mtk', { parentLabel: null, sortOrder: 1 }]]),
  settings,
}

function student(
  enrollmentId: string,
  scores: [string, number][],
  extra: Partial<RaporStudentInput['record']> = {},
): RaporStudentInput {
  return {
    enrollmentId,
    studentName: enrollmentId,
    studentNis: `NIS-${enrollmentId}`,
    subjects: scores.map(([subjectId, scoreValue]) => ({
      subjectId,
      name: subjectId,
      code: null,
      scoreValue,
      predicate: scoreValue >= 90 ? 'A' : 'B',
      description: scoreValue >= 90 ? 'Sangat Baik' : 'Baik',
    })),
    absence: { sickDays: 1, excusedDays: 0, absentDays: 2 },
    record: { ...emptyHomeroomRecordValues(), ...extra },
  }
}

describe('assembleRapor', () => {
  it('computes total, average, class average and dense rank per student', () => {
    const printed = assembleRapor(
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
    const mtk = ali.subjects[0].subject
    expect(mtk.classAverage).toBe(80)
    expect(mtk.letter).toBe('B')
    expect(mtk.predicateLabel).toBe('Baik')
    expect(mtk.words).toBe('delapan puluh')
  })

  it('leaves the promotion line out outside the even semester', () => {
    const [odd] = assembleRapor(
      [
        student('ali', [['mtk', 80]], {
          promotionStatus: 'PROMOTED',
          promotionTarget: 'VIII',
        }),
      ],
      context,
    )
    const [even] = assembleRapor(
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
    const [printed] = assembleRapor(
      [
        student('ali', [['mtk', 80]], {
          extracurriculars: [
            { name: 'Pramuka', score: 88, grade: null },
            { name: 'Silat', score: null, grade: 'C', description: 'Rajin' },
          ],
        }),
      ],
      context,
    )

    expect(printed.extracurriculars).toEqual([
      { name: 'Pramuka', predicate: 'Baik', description: null },
      { name: 'Silat', predicate: 'C', description: 'Rajin' },
    ])
  })

  it('rates the personality on Ibadah, Akhlak and Kerajinan only', () => {
    const [printed] = assembleRapor(
      [
        student('ali', [['mtk', 80]], {
          worshipConduct: 'A',
          moralConduct: 'B',
          diligence: 'C',
          discipline: 'D',
        }),
      ],
      context,
    )

    expect(printed.personality).toEqual([
      {
        aspect: 'Ibadah',
        description:
          'Pelaksanaan ibadah: shalat, infaq, pengajian, dan lainnya',
        letter: 'A',
      },
      {
        aspect: 'Akhlak',
        description:
          'Menjaga lisan, sikap, dan perbuatan, termasuk kedisiplinan',
        letter: 'B',
      },
      {
        aspect: 'Kerajinan',
        description: 'Pelaksanaan PR, keaktifan belajar, prestasi, dan lainnya',
        letter: 'C',
      },
    ])
  })
})
