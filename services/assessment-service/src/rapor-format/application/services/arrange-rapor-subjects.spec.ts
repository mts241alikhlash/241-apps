import {
  arrangeSubjects,
  type SubjectPlacement,
} from './arrange-rapor-subjects.js'

const subject = (subjectId: string, name: string) => ({ subjectId, name })
const place = (parentLabel: string | null, sortOrder: number) => ({
  parentLabel,
  sortOrder,
})
const rows = (entries: ReturnType<typeof arrangeSubjects>) =>
  entries.map((entry) => [
    entry.number,
    entry.parentLabel,
    entry.letter,
    entry.subject.name,
  ])

describe('arrangeSubjects', () => {
  it('lists the subjects in their sort order, numbered one by one', () => {
    const placements = new Map<string, SubjectPlacement>([
      ['mtk', place(null, 2)],
      ['pkn', place(null, 1)],
    ])

    expect(
      rows(
        arrangeSubjects(
          [subject('mtk', 'Matematika'), subject('pkn', 'PKn')],
          placements,
        ),
      ),
    ).toEqual([
      [1, null, null, 'PKn'],
      [2, null, null, 'Matematika'],
    ])
  })

  it('keeps a sub-group together under one number with lettered subjects', () => {
    const placements = new Map<string, SubjectPlacement>([
      ['tafsir', place('Al-Quran', 1)],
      ['fiqih', place("Asy-Syari'ah", 2)],
      ['tajwid', place('Al-Quran', 3)],
      ['mtk', place(null, 4)],
    ])

    expect(
      rows(
        arrangeSubjects(
          [
            subject('tafsir', 'Tafsir'),
            subject('fiqih', 'Fiqih'),
            subject('tajwid', 'Tajwid'),
            subject('mtk', 'Matematika'),
          ],
          placements,
        ),
      ),
    ).toEqual([
      [1, 'Al-Quran', 'a', 'Tafsir'],
      [1, 'Al-Quran', 'b', 'Tajwid'],
      [2, "Asy-Syari'ah", 'a', 'Fiqih'],
      [3, null, null, 'Matematika'],
    ])
  })

  it('prints unplaced subjects last, by name', () => {
    const placements = new Map<string, SubjectPlacement>([
      ['z', place(null, 1)],
    ])

    expect(
      arrangeSubjects(
        [subject('x', 'Zeta'), subject('y', 'Alfa'), subject('z', 'Beta')],
        placements,
      ).map((entry) => entry.subject.name),
    ).toEqual(['Beta', 'Alfa', 'Zeta'])
  })
})
