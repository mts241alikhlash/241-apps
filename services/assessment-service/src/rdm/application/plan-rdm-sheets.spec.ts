import { AssessmentType } from '../../generated/prisma/client.js'
import { planRdmSheets, type RdmPlanItem } from './plan-rdm-sheets.js'

const item = (
  id: string,
  name: string,
  type: AssessmentType,
  extra: Partial<RdmPlanItem> = {},
): RdmPlanItem => ({
  id,
  name,
  type,
  maxScore: 100,
  material: null,
  kktp: null,
  ...extra,
})

const items = [
  item('lit', 'Literasi Digital', AssessmentType.DAILY, { material: 'LD' }),
  item('py', 'Pemrograman Python Dasar', AssessmentType.DAILY, { kktp: 75 }),
  item('asas', 'Asesmen Sumatif Akhir Semester', AssessmentType.FINAL),
]

const scoreMap = new Map<string, Map<string, number | null>>([
  [
    'lit',
    new Map([
      ['e1', 89.5],
      ['e2', 70],
    ]),
  ],
  [
    'py',
    new Map([
      ['e1', 90],
      ['e2', null],
    ]),
  ],
  [
    'asas',
    new Map([
      ['e1', 76.25],
      ['e2', 70],
    ]),
  ],
])

const base = {
  items,
  sumatifTypes: ['DAILY', 'ASSIGNMENT', 'PRACTICAL', 'MIDTERM'],
  sasType: 'FINAL',
  scoreMap,
  students: [
    [7, 'e1'],
    [8, 'e2'],
  ] as [number, string][],
  typeWeights: null,
  templateSheetCount: 15,
}

describe('planRdmSheets', () => {
  it('plans one sheet per DAILY item for DAILY+FINAL weights', () => {
    const sheets = planRdmSheets({ ...base, kind: 'sumatif' })
    expect(sheets.map((sheet) => [sheet.sheetName, sheet.name])).toEqual([
      ['SUM 1', 'Literasi Digital'],
      ['SUM 2', 'Pemrograman Python Dasar'],
    ])
    expect([...sheets[0].scores]).toEqual([
      [7, 90],
      [8, 70],
    ])
    expect([...sheets[1].scores]).toEqual([[7, 90]])
    expect(sheets[0].itemIds).toEqual(['lit'])
    expect(sheets[0].material).toBe('LD')
  })

  it('plans the single SAS sheet', () => {
    const sheets = planRdmSheets({ ...base, kind: 'sas' })
    expect(sheets.map((sheet) => sheet.sheetName)).toEqual(['SAS 1'])
    expect([...sheets[0].scores]).toEqual([
      [7, 76],
      [8, 70],
    ])
  })

  it('uses fallbackKktp when kktp is null', () => {
    const sheets = planRdmSheets({
      ...base,
      kind: 'sumatif',
      fallbackKktp: 70,
    })
    expect(sheets.map((sheet) => sheet.kktp)).toEqual([70, 75])
  })

  it('keeps kktp null without a fallback', () => {
    const sheets = planRdmSheets({ ...base, kind: 'sumatif' })
    expect(sheets[0].kktp).toBeNull()
  })

  it('uses the item name as material when the item has none', () => {
    const sheets = planRdmSheets({ ...base, kind: 'sumatif' })
    expect(sheets.map((sheet) => sheet.material)).toEqual([
      'LD',
      'Pemrograman Python Dasar',
    ])
  })

  it('rejects two SAS items', () => {
    expect(() =>
      planRdmSheets({
        ...base,
        kind: 'sas',
        items: [...items, item('asas2', 'ASAS 2', AssessmentType.FINAL)],
      }),
    ).toThrow()
  })

  it('combines by type when type weights are set and the template matches', () => {
    const sheets = planRdmSheets({
      ...base,
      kind: 'sumatif',
      items: [...items, item('tugas', 'Tugas 1', AssessmentType.ASSIGNMENT)],
      scoreMap: new Map([...scoreMap, ['tugas', new Map([['e1', 80]])]]),
      typeWeights: { DAILY: 50, ASSIGNMENT: 10, FINAL: 40 },
      templateSheetCount: 1,
    })
    expect(sheets).toHaveLength(1)
    expect(sheets[0].sheetName).toBe('SUM 1')
    expect(sheets[0].itemIds.sort()).toEqual(['lit', 'py', 'tugas'])
  })

  it('rejects a template whose SUM count differs from the type-weighted plan', () => {
    expect(() =>
      planRdmSheets({
        ...base,
        kind: 'sumatif',
        items: [...items, item('tugas', 'Tugas 1', AssessmentType.ASSIGNMENT)],
        typeWeights: { DAILY: 50, ASSIGNMENT: 10, FINAL: 40 },
        templateSheetCount: 15,
      }),
    ).toThrow('Atur jumlah Sumatif di RDM')
  })
})
