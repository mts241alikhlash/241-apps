// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/features/lookup/semester', () => ({
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: { data: [{ id: 'sem-1', isActive: true }] },
    }),
  },
}))

import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
import { useHomeroomClassroom } from './useHomeroomClassroom'

const classroom = (id: string, gradeId: string, level: number) => ({
  id,
  code: id.toUpperCase(),
  name: null,
  gradeId,
  gradeName: `Kelas ${level}`,
  gradeLevel: level,
})

const loader = vi.fn().mockResolvedValue({
  data: {
    data: [
      classroom('7a', 'g7', 7),
      classroom('7b', 'g7', 7),
      classroom('9a', 'g9', 9),
    ],
  },
})

async function setup() {
  const state = useHomeroomClassroom(loader)
  await state.loadSemesters()
  await flushPromises()
  return state
}

describe('useHomeroomClassroom', () => {
  it('opens on every grade and every class of the active term', async () => {
    const state = await setup()

    expect(state.selectedSemesterId.value).toBe('sem-1')
    expect(state.selectedGradeId.value).toBe(EVERY_GRADE)
    expect(state.selectedClassroomId.value).toBe(EVERY_CLASSROOM)
    expect(state.targetClassrooms.value.map((c) => c.id)).toEqual([
      '7a',
      '7b',
      '9a',
    ])
    expect(state.gradeOptions.value.map((g) => g.label)).toEqual(['VII', 'IX'])
  })

  it('narrows the classes to the chosen grade', async () => {
    const state = await setup()

    state.selectedGradeId.value = 'g7'
    await nextTick()

    expect(state.classroomOptions.value.map((c) => c.id)).toEqual(['7a', '7b'])
    expect(state.targetClassrooms.value.map((c) => c.id)).toEqual(['7a', '7b'])
  })

  it('goes back to every class when the chosen class leaves the grade', async () => {
    const state = await setup()
    state.selectedClassroomId.value = '9a'
    await nextTick()

    state.selectedGradeId.value = 'g7'
    await flushPromises()

    expect(state.selectedClassroomId.value).toBe(EVERY_CLASSROOM)
  })
})
