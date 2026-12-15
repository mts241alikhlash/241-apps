import { AssessmentType } from '../../../generated/prisma/client.js'
import {
  calculateSubjectGrades,
  calculateSubjectScore,
  calculateTotalAverage,
  classAverages,
  finalWeightsOf,
  predicateFor,
  isTypeWeighted,
  rdmParts,
  sumatifPlanOf,
  type AssessedItem,
  type ScoredAssessment,
  type SubjectGradeInput,
} from './calculate-subject-grades.js'

let nextItem = 0

function assessment(
  type: AssessmentType,
  score: number,
  maxScore = 100,
  itemWeight = 1,
): ScoredAssessment {
  nextItem += 1
  return {
    itemId: `item-${nextItem}`,
    name: `Penilaian ${nextItem}`,
    type,
    score,
    maxScore,
    itemWeight,
  }
}

function item(id: string, type: AssessmentType, maxScore = 100): AssessedItem {
  return { id, name: id, type, maxScore }
}

function scored(
  id: string,
  type: AssessmentType,
  score: number,
  maxScore = 100,
): ScoredAssessment {
  return { itemId: id, name: id, type, score, maxScore, itemWeight: 1 }
}

function subject(
  overrides: Partial<SubjectGradeInput> = {},
): SubjectGradeInput {
  return {
    subjectId: 'sub-1',
    subjectCode: 'MTK',
    subjectName: 'Matematika',
    passingScore: 75,
    typeWeights: { DAILY: 70, FINAL: 30 },
    assessments: [],
    ...overrides,
  }
}

describe('predicateFor', () => {
  it.each([
    [75, 100, 'A'],
    [75, 91.67, 'A'],
    [75, 91.66, 'B'],
    [75, 83.34, 'B'],
    [75, 83.33, 'C'],
    [75, 75, 'C'],
    [75, 74.99, 'D'],
    [75, 0, 'D'],
  ])(
    'passing score %s: a score of %s is %s',
    (passingScore, score, expected) => {
      expect(predicateFor(score, passingScore).predicate).toBe(expected)
    },
  )

  it('moves every band when the passing score moves', () => {
    expect(predicateFor(85, 70).predicate).toBe('B')
    expect(predicateFor(85, 80).predicate).toBe('C')
  })

  it('marks anything below the passing score as not yet passed', () => {
    expect(predicateFor(74.99, 75).isComplete).toBe(false)
    expect(predicateFor(75, 75).isComplete).toBe(true)
  })

  it('treats a passing score of 100 as leaving only the top band', () => {
    expect(predicateFor(100, 100)).toEqual({
      predicate: 'A',
      isComplete: true,
    })
    expect(predicateFor(99, 100)).toEqual({
      predicate: 'D',
      isComplete: false,
    })
  })

  it('clamps a passing score outside 0-100 rather than inverting the scale', () => {
    expect(predicateFor(50, -10).isComplete).toBe(true)
    expect(predicateFor(50, 150).isComplete).toBe(false)
  })
})

describe('calculateSubjectScore', () => {
  it('rounds the Sumatif average before weighting it, as RDM does', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 60, FINAL: 40 },
          assessments: [
            scored('s1', 'DAILY', 80),
            scored('s2', 'DAILY', 85),
            scored('a1', 'FINAL', 87),
          ],
        }),
      ),
    ).toBe(85)
  })

  it('counts an assessed item the student has no score for as zero', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 60, FINAL: 40 },
          assessedItems: [
            item('s1', 'DAILY'),
            item('s2', 'DAILY'),
            item('a1', 'FINAL'),
          ],
          assessments: [scored('s2', 'DAILY', 85), scored('a1', 'FINAL', 87)],
        }),
      ),
    ).toBe(61)
  })

  it('counts a missing ASAS score as zero when the class sat ASAS', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 50, FINAL: 50 },
          assessedItems: [
            item('s1', 'DAILY'),
            item('s2', 'DAILY'),
            item('s3', 'DAILY'),
            item('s4', 'DAILY'),
            item('a1', 'FINAL'),
          ],
          assessments: [
            scored('s1', 'DAILY', 80),
            scored('s2', 'DAILY', 85),
            scored('s3', 'DAILY', 87),
            scored('s4', 'DAILY', 90),
          ],
        }),
      ),
    ).toBe(43)
  })

  it('averages every Sumatif item equally while only the Sumatif total is weighted', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 100 },
          assessments: [
            assessment('DAILY', 100, 100, 3),
            assessment('ASSIGNMENT', 50),
            assessment('MIDTERM', 60),
          ],
        }),
      ),
    ).toBe(70)
  })

  it('turns each item into a whole 0-100 value before averaging', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 100 },
          assessments: [
            assessment('DAILY', 8.75, 10),
            assessment('DAILY', 8.74, 10),
          ],
        }),
      ),
    ).toBe(88)
  })

  it('weighs Sumatif and ASAS 60:40 when the class-subject has no weights', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: {},
          assessments: [assessment('DAILY', 80), assessment('FINAL', 91)],
        }),
      ),
    ).toBe(84)
  })

  it('uses Sumatif alone when the class has no ASAS item', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 60, FINAL: 40 },
          assessments: [assessment('DAILY', 78)],
        }),
      ),
    ).toBe(78)
  })

  it('has no score before anything is graded', () => {
    expect(calculateSubjectScore(subject())).toBeNull()
  })

  it('skips an item with a non-positive maximum instead of dividing by it', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 100 },
          assessments: [assessment('DAILY', 5, 0), assessment('DAILY', 90)],
        }),
      ),
    ).toBe(90)
  })
})

describe('Sumatif weighted by type', () => {
  it('weighs each type average inside Sumatif, then Sumatif against ASAS', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 30, MIDTERM: 30, FINAL: 40 },
          assessments: [
            assessment('DAILY', 80),
            assessment('DAILY', 90),
            assessment('MIDTERM', 70),
            assessment('FINAL', 80),
          ],
        }),
      ),
    ).toBe(79)
  })

  it('leaves out a type weighted 0', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 60, ASSIGNMENT: 0, FINAL: 40 },
          assessments: [
            assessment('DAILY', 80),
            assessment('ASSIGNMENT', 20),
            assessment('FINAL', 80),
          ],
        }),
      ),
    ).toBe(80)
  })

  it('shares the Sumatif weight among the types that have items', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 30, PRACTICAL: 30, FINAL: 40 },
          assessments: [assessment('DAILY', 80), assessment('FINAL', 70)],
        }),
      ),
    ).toBe(76)
  })

  it('counts an empty score as 0 inside its type', () => {
    expect(
      rdmParts(
        subject({
          typeWeights: { DAILY: 30, MIDTERM: 30, FINAL: 40 },
          assessedItems: [
            item('d1', 'DAILY'),
            item('d2', 'DAILY'),
            item('m1', 'MIDTERM'),
          ],
          assessments: [scored('d1', 'DAILY', 80), scored('m1', 'MIDTERM', 70)],
        }),
      ),
    ).toEqual({ sumatif: 55, sas: null, missingItemIds: ['d2'] })
  })

  it('has no Sumatif when every type with items is weighted 0', () => {
    expect(
      calculateSubjectScore(
        subject({
          typeWeights: { DAILY: 0, ASSIGNMENT: 0, FINAL: 100 },
          assessments: [assessment('ASSIGNMENT', 70), assessment('FINAL', 80)],
        }),
      ),
    ).toBe(80)
  })

  it('rounds each type average before averaging, as RDM does with one sheet per type', () => {
    expect(
      rdmParts(
        subject({
          typeWeights: { DAILY: 30, MIDTERM: 30, FINAL: 40 },
          assessments: [
            assessment('DAILY', 84),
            assessment('DAILY', 85),
            assessment('MIDTERM', 70),
          ],
        }),
      ).sumatif,
    ).toBe(78)
  })

  it('averages every item when the type weights follow the item counts', () => {
    expect(
      rdmParts(
        subject({
          typeWeights: { DAILY: 45, MIDTERM: 15, FINAL: 40 },
          assessments: [
            assessment('DAILY', 80),
            assessment('DAILY', 85),
            assessment('DAILY', 86),
            assessment('MIDTERM', 70),
          ],
        }),
      ).sumatif,
    ).toBe(80)
  })

  it('keeps unequal type weights unrounded inside one combined value', () => {
    expect(
      rdmParts(
        subject({
          typeWeights: { DAILY: 42, MIDTERM: 18, FINAL: 40 },
          assessments: [
            assessment('DAILY', 84),
            assessment('DAILY', 85),
            assessment('MIDTERM', 70),
          ],
        }),
      ).sumatif,
    ).toBe(80)
  })

  it('applies only once a type other than Harian has a weight row', () => {
    expect(isTypeWeighted({ DAILY: 60, FINAL: 40 })).toBe(false)
    expect(isTypeWeighted({})).toBe(false)
    expect(isTypeWeighted({ DAILY: 60, MIDTERM: 0, FINAL: 40 })).toBe(true)
  })
})

describe('sumatifPlanOf', () => {
  const items = [
    { id: 'd1', type: 'DAILY' as const },
    { id: 'd2', type: 'DAILY' as const },
    { id: 'm1', type: 'MIDTERM' as const },
    { id: 'a1', type: 'ASSIGNMENT' as const },
    { id: 'f1', type: 'FINAL' as const },
  ]
  const layoutOf = (typeWeights: SubjectGradeInput['typeWeights']) => {
    const plan = sumatifPlanOf(items, typeWeights)
    return [
      plan.layout,
      plan.groups.map((group) => group.items.map((entry) => entry.id)),
    ]
  }

  it('sends each item when no type weights are set', () => {
    expect(layoutOf({ DAILY: 60, FINAL: 40 })).toEqual([
      'item',
      [['d1'], ['d2'], ['m1'], ['a1']],
    ])
  })

  it('sends each item of the weighted types when weights follow item counts', () => {
    expect(layoutOf({ DAILY: 40, MIDTERM: 20, ASSIGNMENT: 0 })).toEqual([
      'item',
      [['d1'], ['d2'], ['m1']],
    ])
  })

  it('sends one value per type when the weighted types share equally', () => {
    expect(layoutOf({ DAILY: 20, MIDTERM: 20, ASSIGNMENT: 20 })).toEqual([
      'type',
      [['d1', 'd2'], ['a1'], ['m1']],
    ])
  })

  it('sends one combined value when the weights differ', () => {
    expect(layoutOf({ DAILY: 30, MIDTERM: 20, ASSIGNMENT: 10 })).toEqual([
      'combined',
      [['d1', 'd2', 'a1', 'm1']],
    ])
  })

  it('has no groups when every type with items is weighted 0', () => {
    expect(layoutOf({ DAILY: 0, MIDTERM: 0, ASSIGNMENT: 0 })).toEqual([
      'item',
      [],
    ])
  })
})

describe('finalWeightsOf', () => {
  it('adds every non-ASAS type weight into the Sumatif weight', () => {
    expect(
      finalWeightsOf({ DAILY: 30, ASSIGNMENT: 20, MIDTERM: 10, FINAL: 40 }),
    ).toEqual({ sumatif: 60, sas: 40 })
  })

  it('falls back to 60:40 when nothing is weighted', () => {
    expect(finalWeightsOf({})).toEqual({ sumatif: 60, sas: 40 })
    expect(finalWeightsOf({ DAILY: 0, FINAL: 0 })).toEqual({
      sumatif: 60,
      sas: 40,
    })
  })
})

describe('rdmParts', () => {
  it('reports the rounded Sumatif and SAS values and the items left empty', () => {
    expect(
      rdmParts(
        subject({
          assessedItems: [
            item('s1', 'DAILY'),
            item('s2', 'MIDTERM'),
            item('a1', 'FINAL'),
          ],
          assessments: [scored('s1', 'DAILY', 85), scored('a1', 'FINAL', 87)],
        }),
      ),
    ).toEqual({ sumatif: 43, sas: 87, missingItemIds: ['s2'] })
  })
})

describe('calculateSubjectGrades', () => {
  it('numbers the rows and formats the score for print', () => {
    const [row] = calculateSubjectGrades([
      subject({
        typeWeights: { DAILY: 100 },
        assessments: [assessment('DAILY', 80), assessment('DAILY', 85)],
      }),
    ])

    expect(row).toMatchObject({
      no: 1,
      code: 'MTK',
      name: 'Matematika',
      score: '83',
      scoreValue: 83,
      passingScore: 75,
      predicate: 'C',
      description: 'Cukup',
      isComplete: true,
    })
  })

  it('derives the predicate from the rounded score', () => {
    const [row] = calculateSubjectGrades([
      subject({
        passingScore: 75,
        typeWeights: { DAILY: 100 },
        assessments: [assessment('DAILY', 74.999, 100)],
      }),
    ])

    expect(row?.score).toBe('75')
    expect(row?.isComplete).toBe(true)
  })

  it('leaves out a subject that has nothing graded', () => {
    const rows = calculateSubjectGrades([
      subject({ subjectId: 'sub-1', assessments: [assessment('DAILY', 80)] }),
      subject({ subjectId: 'sub-2', assessments: [] }),
    ])

    expect(rows).toHaveLength(1)
    expect(rows[0]?.subjectId).toBe('sub-1')
    expect(rows[0]?.no).toBe(1)
  })

  it('carries the passing score each subject was judged against', () => {
    const rows = calculateSubjectGrades([
      subject({
        subjectId: 'sub-1',
        passingScore: 70,
        typeWeights: { DAILY: 100 },
        assessments: [assessment('DAILY', 72)],
      }),
      subject({
        subjectId: 'sub-2',
        passingScore: 80,
        typeWeights: { DAILY: 100 },
        assessments: [assessment('DAILY', 72)],
      }),
    ])

    expect(rows[0]).toMatchObject({ passingScore: 70, isComplete: true })
    expect(rows[1]).toMatchObject({ passingScore: 80, isComplete: false })
  })

  it('returns nothing for a student with no scores at all', () => {
    expect(calculateSubjectGrades([])).toEqual([])
  })
})

describe('calculateTotalAverage', () => {
  it('averages the subjects, not the assessments', () => {
    const rows = calculateSubjectGrades([
      subject({
        subjectId: 'sub-1',
        typeWeights: { DAILY: 100 },
        assessments: Array.from({ length: 12 }, () => assessment('DAILY', 60)),
      }),
      subject({
        subjectId: 'sub-2',
        typeWeights: { DAILY: 100 },
        assessments: [assessment('DAILY', 90)],
      }),
    ])

    expect(calculateTotalAverage(rows)).toBe(75)
  })

  it('has no average without a graded subject', () => {
    expect(calculateTotalAverage([])).toBeNull()
  })
})

describe('manual final score', () => {
  it('wins over the weighted scores', async () => {
    const { calculateSubjectScore } =
      await import('./calculate-subject-grades.js')
    expect(
      calculateSubjectScore({
        subjectId: 's',
        subjectCode: null,
        subjectName: 'S',
        passingScore: 75,
        typeWeights: {},
        assessments: [scored('d1', 'DAILY', 50)],
        manualScore: 90,
      }),
    ).toBe(90)
  })
})

describe('classAverages', () => {
  const row = (subjectId: string, scoreValue: number) => ({
    subjectId,
    scoreValue,
  })

  it('divides by every subject the class has, so a missing subject counts as 0', () => {
    expect(
      classAverages([
        [row('mtk', 88), row('ipa', 88), row('uf', 84)],
        [row('mtk', 88), row('ipa', 88)],
      ]),
    ).toEqual([86.67, 58.67])
  })

  it('leaves a student with no sent subject without an average', () => {
    expect(classAverages([[row('mtk', 80)], []])).toEqual([80, null])
  })
})

describe('competency text', () => {
  it('uses material when present', () => {
    const [row] = calculateSubjectGrades([
      subject({
        typeWeights: { DAILY: 100 },
        assessments: [
          {
            ...scored('d1', 'DAILY', 90),
            name: 'UH 1',
            material: 'Aljabar Linear',
          },
          {
            ...scored('d2', 'DAILY', 60),
            name: 'UH 2',
            material: 'Geometri',
          },
        ],
      }),
    ])

    expect(row?.competency).toBe(
      'Menunjukkan penguasaan yang baik dalam Aljabar Linear, perlu ditingkatkan dalam Geometri',
    )
  })

  it('falls back to non-exam assessment names when material is empty', () => {
    const [row] = calculateSubjectGrades([
      subject({
        typeWeights: { DAILY: 50, PRACTICAL: 50 },
        assessments: [
          {
            ...scored('d1', 'DAILY', 92),
            name: 'Mind Map Cabang Ilmu Sains',
            material: '   ',
          },
          {
            ...scored('p1', 'PRACTICAL', 65),
            name: 'Praktikum Pengukuran',
            material: null,
          },
          {
            ...scored('f1', 'FINAL', 100),
            name: 'Asesmen Sumatif Akhir Semester',
            material: null,
          },
        ],
      }),
    ])

    expect(row?.competency).toBe(
      'Menunjukkan penguasaan yang baik dalam Mind Map Cabang Ilmu Sains, perlu ditingkatkan dalam Praktikum Pengukuran',
    )
  })

  it('prefers material over assessment name when the subject has mixed items', () => {
    const [row] = calculateSubjectGrades([
      subject({
        typeWeights: { DAILY: 100 },
        assessments: [
          {
            ...scored('d1', 'DAILY', 95),
            name: 'SUM 2',
            material: null,
          },
          {
            ...scored('d2', 'DAILY', 80),
            name: 'pohon waris',
            material: 'nama ahli waris',
          },
        ],
      }),
    ])

    expect(row?.competency).toBe(
      'Menunjukkan penguasaan yang sangat baik dalam nama ahli waris',
    )
  })

  it('does not fall back to MIDTERM or FINAL names when no daily item exists', () => {
    const [row] = calculateSubjectGrades([
      subject({
        typeWeights: { MIDTERM: 40, FINAL: 60 },
        assessments: [
          {
            ...scored('m1', 'MIDTERM', 85),
            name: 'Asesmen Sumatif Tengah Semester',
            material: null,
          },
          {
            ...scored('f1', 'FINAL', 88),
            name: 'Asesmen Sumatif Akhir Semester',
            material: '',
          },
        ],
      }),
    ])

    expect(row?.competency).toBeNull()
  })

  it('joins multiple passed materials with Indonesian conjunction', () => {
    const [row] = calculateSubjectGrades([
      subject({
        passingScore: 75,
        typeWeights: { DAILY: 100 },
        assessments: [
          {
            ...scored('d1', 'DAILY', 95),
            name: 'Literasi Digital',
            material: 'Literasi Digital',
          },
          {
            ...scored('d2', 'DAILY', 90),
            name: 'Pemrograman Python Dasar',
            material: 'Pemrograman Python Dasar',
          },
        ],
      }),
    ])

    expect(row?.competency).toBe(
      'Menunjukkan penguasaan yang sangat baik dalam Literasi Digital dan Pemrograman Python Dasar',
    )
  })

  it('caps mastered materials at 3 unique highest-scoring items', () => {
    const [row] = calculateSubjectGrades([
      subject({
        passingScore: 75,
        typeWeights: { DAILY: 100 },
        assessments: [
          { ...scored('d1', 'DAILY', 98), name: '1', material: 'Aljabar' },
          { ...scored('d2', 'DAILY', 96), name: '2', material: 'aljabar' },
          { ...scored('d3', 'DAILY', 92), name: '3', material: 'Geometri' },
          { ...scored('d4', 'DAILY', 88), name: '4', material: 'Statistika' },
          { ...scored('d5', 'DAILY', 82), name: '5', material: 'Peluang' },
        ],
      }),
    ])

    expect(row?.competency).toBe(
      'Menunjukkan penguasaan yang sangat baik dalam Aljabar, Geometri, dan Statistika',
    )
  })

  it('caps below-passing items at 3 lowest and never repeats the lead item when all fail', () => {
    const [mixed] = calculateSubjectGrades([
      subject({
        passingScore: 75,
        typeWeights: { DAILY: 100 },
        assessments: [
          { ...scored('d1', 'DAILY', 90), name: '1', material: 'Aljabar' },
          { ...scored('d2', 'DAILY', 85), name: '2', material: 'Geometri' },
          { ...scored('d3', 'DAILY', 70), name: '3', material: 'Peluang' },
          { ...scored('d4', 'DAILY', 65), name: '4', material: 'Statistika' },
          { ...scored('d5', 'DAILY', 55), name: '5', material: 'Trigonometri' },
          { ...scored('d6', 'DAILY', 45), name: '6', material: 'Logaritma' },
        ],
      }),
    ])

    expect(mixed?.competency).toBe(
      'Menunjukkan penguasaan yang cukup dalam Aljabar dan Geometri, perlu ditingkatkan dalam Logaritma, Trigonometri, dan Statistika',
    )

    const [allFailed] = calculateSubjectGrades([
      subject({
        passingScore: 75,
        typeWeights: { DAILY: 100 },
        assessments: [
          { ...scored('d1', 'DAILY', 70), name: '1', material: 'Aljabar' },
          { ...scored('d2', 'DAILY', 60), name: '2', material: 'Geometri' },
          { ...scored('d3', 'DAILY', 50), name: '3', material: 'Peluang' },
        ],
      }),
    ])

    expect(allFailed?.competency).toBe(
      'Menunjukkan penguasaan yang cukup dalam Aljabar, perlu ditingkatkan dalam Peluang dan Geometri',
    )
  })
})
