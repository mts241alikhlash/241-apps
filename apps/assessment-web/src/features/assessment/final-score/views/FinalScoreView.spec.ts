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
const downloadPdf = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ data: new Blob(['%PDF']) }),
)
const classroom = vi.hoisted(() => (id: string, level: number) => ({
  id,
  code: `${level}A`,
  name: null,
  gradeId: `g${level}`,
  gradeName: `Kelas ${level}`,
  gradeLevel: level,
}))
const fixture = vi.hoisted(() => ({
  classrooms: [] as ReturnType<typeof classroom>[],
}))

vi.mock('../api/finalScoreApi', () => ({
  finalScoreApi: {
    saveManual,
    downloadPdf,
    getClassrooms: vi.fn(() =>
      Promise.resolve({ data: { data: fixture.classrooms } }),
    ),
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
  it('waits for a class when several are open', async () => {
    fixture.classrooms = [classroom('c7a', 7), classroom('c8a', 8)]
    const { w } = await mountAt('/report-card/final-scores')

    expect(w.text()).toContain('Pilih tingkat dan kelas terlebih dahulu.')
  })

  it('picks the only class and subject and lists its students', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const { w } = await mountAt('/report-card/final-scores')

    const names = rows(w).map((r) => r.find((c) => c.startsWith('Siswa')))
    expect(names).toEqual(['Siswa a', 'Siswa b'])
  })

  it('saves a manual final score for the whole class', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const { w } = await mountAt('/report-card/final-scores')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Ubah')!
      .trigger('click')
    await w.find('input[aria-label="Nilai ubah Siswa a"]').setValue('88')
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

  it('prints the shown subject of the class', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const { w } = await mountAt('/report-card/final-scores')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Cetak')!
      .trigger('click')
    await flushPromises()

    expect(downloadPdf).toHaveBeenCalledWith('c7a', 'mtk', 'sem-1')
    expect(open).toHaveBeenCalledOnce()
  })
})
