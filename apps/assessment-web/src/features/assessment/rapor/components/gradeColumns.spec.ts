import { describe, expect, it, vi } from 'vitest'
import { createTodayLessonColumns } from '../../my-dashboard/components/todayLessonColumns'
import { classroomText, columns } from './columns'
import type { RaporData } from '../types'
import { createMyRaporColumns } from './myRaporColumns'

const headers = (list: { header?: unknown }[]) => list.map((c) => c.header)

describe('grade column', () => {
  it.each([
    ['Rapor', columns],
    ['Rapor Saya', createMyRaporColumns(vi.fn())],
    ['Jadwal Hari Ini', createTodayLessonColumns('2026-12-01')],
  ])('sits right before Kelas in %s', (_name, list) => {
    const names = headers(list)
    expect(names[names.indexOf('Kelas') - 1]).toBe('Tingkat')
  })
})

describe('classroom column', () => {
  it('shows the classroom code', () => {
    expect(
      classroomText({
        enrollment: { classroom: { code: 'VII-A' } },
      } as unknown as RaporData),
    ).toBe('VII-A')
  })
})
