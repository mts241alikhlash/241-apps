import { describe, expect, it } from 'vitest'
import {
  buildLayoutRows,
  moveRow,
  setRowGroup,
  toLayoutPayload,
  type LayoutRow,
} from './layoutRows'

const subjects = [
  { id: 'tafsir', name: 'Tafsir' },
  { id: 'pkn', name: 'PKn' },
  { id: 'mtk', name: 'Matematika' },
]

const rowsOf = (...rows: Partial<LayoutRow>[]): LayoutRow[] =>
  rows.map((row) => ({
    subjectId: 'x',
    name: 'x',
    groupCode: 'SHARIAH',
    parentLabel: '',
    sortOrder: 1,
    ...row,
  }))

describe('buildLayoutRows', () => {
  it('puts unplaced subjects in the flagship group, after placed ones', () => {
    const rows = buildLayoutRows(subjects, [
      {
        subjectId: 'pkn',
        groupCode: 'HUMANITIES',
        parentLabel: null,
        sortOrder: 1,
      },
    ])

    expect(rows.map((row) => [row.name, row.groupCode])).toEqual([
      ['PKn', 'HUMANITIES'],
      ['Matematika', 'FLAGSHIP_PROGRAM'],
      ['Tafsir', 'FLAGSHIP_PROGRAM'],
    ])
  })

  it('keeps the saved parent label and renumbers the order', () => {
    const [row] = buildLayoutRows(
      [{ id: 'tafsir', name: 'Tafsir' }],
      [
        {
          subjectId: 'tafsir',
          groupCode: 'SHARIAH',
          parentLabel: 'Al-Quran',
          sortOrder: 7,
        },
      ],
    )

    expect(row).toMatchObject({ parentLabel: 'Al-Quran', sortOrder: 1 })
  })
})

describe('moveRow', () => {
  it('swaps a row with its neighbour in the same group and renumbers', () => {
    const rows = rowsOf(
      { name: 'A', sortOrder: 1 },
      { name: 'B', sortOrder: 2 },
    )

    const moved = moveRow(rows, 1, -1)

    expect(moved.map((row) => [row.name, row.sortOrder])).toEqual([
      ['B', 1],
      ['A', 2],
    ])
  })

  it('does not move a row across a group boundary', () => {
    const rows = rowsOf(
      { name: 'A', groupCode: 'SHARIAH' },
      { name: 'B', groupCode: 'HUMANITIES' },
    )

    expect(moveRow(rows, 1, -1)).toEqual(rows)
  })
})

describe('setRowGroup and toLayoutPayload', () => {
  it('changes the group of one row and sends blank parent labels as null', () => {
    const rows = rowsOf(
      { name: 'A', parentLabel: '  ' },
      { name: 'B', parentLabel: 'Al-Quran' },
    )

    const changed = setRowGroup(rows, 0, 'NATURAL_SCIENCES')
    const payload = toLayoutPayload(changed)

    expect(payload[0]).toMatchObject({
      groupCode: 'NATURAL_SCIENCES',
      parentLabel: null,
    })
    expect(payload[1]).toMatchObject({
      groupCode: 'SHARIAH',
      parentLabel: 'Al-Quran',
    })
  })
})
