// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

vi.mock('@/features/lookup/semester', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: { data: [{ id: 'sem-1', isActive: true }] },
    }),
  },
}))

const student = (
  id: string,
  score: number | null,
  isComplete: boolean | null,
) => ({
  enrollmentId: id,
  studentName: `Siswa ${id}`,
  studentNis: id,
  studentNisn: null,
  daily: score,
  assignment: null,
  midterm: null,
  final: null,
  score,
  predicate: score === null ? null : 'B',
  isComplete,
  typeWeights: {},
  items: [],
})

const saveManual = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../api/finalScoreApi', () => ({
  finalScoreApi: {
    saveManual,
    getClassrooms: vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            id: 'c7a',
            code: '7A',
            name: null,
            gradeId: 'g7',
            gradeName: 'Kelas 7',
            gradeLevel: 7,
          },
          {
            id: 'c8a',
            code: '8A',
            name: null,
            gradeId: 'g8',
            gradeName: 'Kelas 8',
            gradeLevel: 8,
          },
        ],
      },
    }),
    getClassroom: vi.fn((classroomId: string) =>
      Promise.resolve({
        data: {
          data: {
            classroomId,
            semesterId: 'sem-1',
            subjects: [
              {
                subjectId: 'mtk',
                name: 'Matematika',
                code: null,
                passingScore: 75,
                canEditManual: true,
                students:
                  classroomId === 'c7a'
                    ? [student('a', 80, true), student('b', 60, false)]
                    : [student('c', 90, true)],
              },
            ],
          },
        },
      }),
    ),
  },
}))

import FinalScoreView from './FinalScoreView.vue'

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/report-card/final-scores', component: FinalScoreView }],
  })
  await router.push(path)
  await router.isReady()
  const w = mount(FinalScoreView, {
    global: { plugins: [router, createPinia()], stubs: { ActionCell: true } },
  })
  await flushPromises()
  return { w, router }
}

const rows = (w: ReturnType<typeof mount>) =>
  w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

afterEach(() => {
  document.body.innerHTML = ''
})

describe('FinalScoreView', () => {
  it('opens on subjects with the counts and averages of every class', async () => {
    const { w } = await mountAt('/report-card/final-scores')

    expect(rows(w)[0]).toEqual(
      expect.arrayContaining([
        'Matematika',
        '2 tingkat',
        '2 kelas',
        '3 siswa',
        '76,67',
        '75',
        '1',
      ]),
    )
  })

  it('drills from a subject to its grades, classes and students', async () => {
    const { w, router } = await mountAt('/report-card/final-scores')

    await w.find('tbody tr').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ subject: 'mtk' })
    expect(rows(w).map((r) => r[0])).toEqual(['VII', 'VIII'])

    await router.push({
      query: { subject: 'mtk', grade: 'g7', classroom: 'c7a' },
    })
    await flushPromises()
    expect(rows(w).map((r) => r[1])).toEqual(['Siswa a', 'Siswa b'])
    expect(w.text()).toContain('Belum')
  })

  it('saves a manual final score for the whole class', async () => {
    const { w } = await mountAt(
      '/report-card/final-scores?subject=mtk&grade=g7&classroom=c7a',
    )
    await w
      .findAll('button')
      .find((b) => b.text() === 'Ubah')!
      .trigger('click')
    await w.find('input[aria-label="Nilai manual Siswa a"]').setValue('88')
    await flushPromises()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()

    expect(saveManual).toHaveBeenCalledWith(
      'c7a',
      'mtk',
      [
        { enrollmentId: 'a', score: 88 },
        { enrollmentId: 'b', score: null },
      ],
      'sem-1',
    )
  })
})
