import {
  arrangeSubjects,
  type SubjectPlacement,
} from './arrange-persis-subjects.js'

const subject = (subjectId: string, name: string) => ({ subjectId, name })

describe('arrangeSubjects', () => {
  it('orders groups A to D and keeps the sort order inside a group', () => {
    const subjects = [
      subject('pkn', 'PKn'),
      subject('tajwid', 'Tajwid'),
      subject('mtk', 'Matematika'),
    ]
    const placements = new Map<string, SubjectPlacement>([
      ['pkn', { groupCode: 'HUMANITIES', parentLabel: null, sortOrder: 2 }],
      ['tajwid', { groupCode: 'SHARIAH', parentLabel: null, sortOrder: 1 }],
      [
        'mtk',
        { groupCode: 'NATURAL_SCIENCES', parentLabel: null, sortOrder: 1 },
      ],
    ])

    const groups = arrangeSubjects(subjects, placements)

    expect(groups.map((group) => group.code)).toEqual([
      'SHARIAH',
      'HUMANITIES',
      'NATURAL_SCIENCES',
    ])
    expect(groups[0].heading).toBe("A. Al-Ulum Asy-Syar'iyyah")
  })

  it('letters the children of a parent heading and keeps them together', () => {
    const subjects = [
      subject('tafsir', 'Tafsir'),
      subject('fiqih', 'Fiqih'),
      subject('tajwid', 'Tajwid'),
    ]
    const placements = new Map<string, SubjectPlacement>([
      [
        'tafsir',
        { groupCode: 'SHARIAH', parentLabel: 'Al-Quran', sortOrder: 1 },
      ],
      [
        'fiqih',
        { groupCode: 'SHARIAH', parentLabel: "Asy-Syari'ah", sortOrder: 2 },
      ],
      [
        'tajwid',
        { groupCode: 'SHARIAH', parentLabel: 'Al-Quran', sortOrder: 3 },
      ],
    ])

    const [shariah] = arrangeSubjects(subjects, placements)

    expect(
      shariah.entries.map((entry) => [
        entry.parentLabel,
        entry.letter,
        entry.subject.name,
      ]),
    ).toEqual([
      ['Al-Quran', 'a', 'Tafsir'],
      ['Al-Quran', 'b', 'Tajwid'],
      ["Asy-Syari'ah", 'a', 'Fiqih'],
    ])
  })

  it('prints unplaced subjects last in the flagship group', () => {
    const subjects = [
      subject('x', 'Zeta'),
      subject('y', 'Alfa'),
      subject('z', 'Beta'),
    ]
    const placements = new Map<string, SubjectPlacement>([
      ['z', { groupCode: 'FLAGSHIP_PROGRAM', parentLabel: null, sortOrder: 1 }],
    ])

    const [flagship] = arrangeSubjects(subjects, placements)

    expect(flagship.code).toBe('FLAGSHIP_PROGRAM')
    expect(flagship.entries.map((entry) => entry.subject.name)).toEqual([
      'Beta',
      'Alfa',
      'Zeta',
    ])
  })
})
