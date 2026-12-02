import { compareStudents } from './student-sort.js'

const row = (
  id: string,
  over: {
    nis?: string
    name?: string
    level?: number | null
    code?: string
  } = {},
) => ({
  id,
  nis: over.nis ?? id,
  nisn: id,
  user: {
    id,
    identifier: id,
    isActive: true,
    profile: { name: over.name ?? id },
  },
  grade:
    over.level === null ? null : { id: 'g', name: 'g', level: over.level ?? 7 },
  enrollments: over.code ? [{ classroom: { code: over.code } }] : [],
})

describe('compareStudents', () => {
  it('orders grades by level, not by name', () => {
    const rows = [
      row('a', { level: 10 }),
      row('b', { level: 7 }),
      row('c', { level: 8 }),
    ]

    expect(rows.sort(compareStudents('grade', 'asc')).map((r) => r.id)).toEqual(
      ['b', 'c', 'a'],
    )
    expect(
      rows.sort(compareStudents('grade', 'desc')).map((r) => r.id),
    ).toEqual(['a', 'c', 'b'])
  })

  it('compares numbers inside text as numbers', () => {
    const rows = [row('a', { nis: '10' }), row('b', { nis: '9' })]

    expect(rows.sort(compareStudents('nis', 'asc')).map((r) => r.id)).toEqual([
      'b',
      'a',
    ])
  })

  it('ends with the id so equal values keep a stable order in both directions', () => {
    const rows = [
      row('c', { name: 'Ali' }),
      row('a', { name: 'Ali' }),
      row('b', { name: 'Ali' }),
    ]

    expect(rows.sort(compareStudents('name', 'asc')).map((r) => r.id)).toEqual([
      'a',
      'b',
      'c',
    ])
    expect(rows.sort(compareStudents('name', 'desc')).map((r) => r.id)).toEqual(
      ['a', 'b', 'c'],
    )
  })

  it('puts students without a classroom or grade first when ascending', () => {
    const rows = [
      row('a', { code: '7-A' }),
      row('b'),
      row('c', { level: null }),
    ]

    expect(rows.sort(compareStudents('classroom', 'asc'))[0].id).toBe('b')
    expect(rows.sort(compareStudents('grade', 'asc'))[0].id).toBe('c')
  })
})
