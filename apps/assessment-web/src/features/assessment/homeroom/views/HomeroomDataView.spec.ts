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

const student = (id: string) => ({
  enrollmentId: id,
  studentName: `Siswa ${id}`,
  studentNis: id,
  extracurriculars: [],
  achievements: id === 'a' ? [{ name: 'Juara MTQ', note: 'Juara 1' }] : [],
  worshipConduct: null,
  moralConduct: null,
  diligence: null,
  discipline: null,
  neatness: null,
  cleanliness: null,
  sickDays: 0,
  excusedDays: 0,
  absentDays: 0,
  homeroomNote: null,
})

const option = vi.hoisted(
  () => (id: string, code: string, grade: string, level: number) => ({
    id,
    code,
    name: null,
    gradeId: grade,
    gradeName: `Kelas ${level}`,
    gradeLevel: level,
  }),
)

const saveData = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ data: { data: { saved: 1 } } }),
)

vi.mock('../../final-score/api/finalScoreApi', () => ({
  finalScoreApi: {
    getClassroom: vi.fn().mockResolvedValue({
      data: {
        data: {
          subjects: [
            {
              subjectId: 'mtk',
              name: 'Matematika',
              passingScore: 75,
              students: [
                {
                  enrollmentId: 'a',
                  studentNisn: '0099',
                  score: 88,
                  predicate: 'B',
                  isComplete: true,
                },
              ],
            },
          ],
        },
      },
    }),
  },
}))

vi.mock('../api/homeroomApi', () => ({
  homeroomApi: {
    saveData,
    getLegger: vi.fn().mockResolvedValue({
      data: {
        data: {
          subjects: [],
          students: [{ enrollmentId: 'a', total: 88, average: 88, rank: 1 }],
        },
      },
    }),
    getClassrooms: vi.fn().mockResolvedValue({
      data: {
        data: [option('c7a', '7A', 'g7', 7), option('c8a', '8A', 'g8', 8)],
      },
    }),
    getData: vi.fn((classroomId: string) =>
      Promise.resolve({
        data: {
          data: {
            isEvenSemester: false,
            students:
              classroomId === 'c7a'
                ? [student('a'), student('b')]
                : [student('c')],
          },
        },
      }),
    ),
  },
}))

import HomeroomDataView from './HomeroomDataView.vue'

async function mountAt(query: Record<string, string> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/class-teacher/report-data', component: HomeroomDataView },
    ],
  })
  await router.push({ path: '/class-teacher/report-data', query })
  await router.isReady()
  const w = mount(HomeroomDataView, {
    global: { plugins: [router, createPinia()], stubs: { ActionCell: true } },
  })
  await flushPromises()
  return { w, router }
}

const rows = (w: ReturnType<typeof mount>) =>
  w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

const printButton = (w: ReturnType<typeof mount>) =>
  w.findAll('button').find((b) => b.text() === 'Cetak Rapor Kelas')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('HomeroomDataView', () => {
  it('opens on grades with their class and student counts', async () => {
    const { w } = await mountAt()

    expect(rows(w)).toEqual([
      ['VII', '1 kelas', '2 siswa'],
      ['VIII', '1 kelas', '1 siswa'],
    ])
    expect(printButton(w)).toBeUndefined()
  })

  it('drills from a grade to its classes and students', async () => {
    const { w, router } = await mountAt()

    await w.find('tbody tr').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ grade: 'g7' })
    expect(rows(w)).toEqual([['7A', '2 siswa']])

    await w.find('tbody tr').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({
      grade: 'g7',
      classroom: 'c7a',
    })
    expect(w.find('tbody').text()).toContain('Siswa a')
    expect(w.find('tbody').text()).not.toContain('Siswa c')
    expect(printButton(w)).toBeDefined()
  })

  it('opens a student on its own page with scores, average and rank', async () => {
    const { w, router } = await mountAt({ grade: 'g7', classroom: 'c7a' })

    await w.find('tbody tr').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.student).toBe('a')
    expect(w.text()).toContain('Matematika')
    expect(w.text()).toContain('1 dari 2')
    expect(w.text()).toContain('Kokurikuler')
  })

  it('saves the kokurikuler note and moves to the next student', async () => {
    const { w, router } = await mountAt({
      grade: 'g7',
      classroom: 'c7a',
      student: 'a',
    })

    await w.find('textarea').setValue('Aktif projek')
    await flushPromises()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan & berikutnya')!
      .trigger('click')
    await flushPromises()

    expect(saveData).toHaveBeenCalledWith(
      'c7a',
      [
        expect.objectContaining({
          enrollmentId: 'a',
          cocurricularNote: 'Aktif projek',
        }),
      ],
      'sem-1',
    )
    expect(router.currentRoute.value.query.student).toBe('b')
  })

  it('shows who the student is and groups the sections in cards', async () => {
    const { w } = await mountAt({ grade: 'g7', classroom: 'c7a', student: 'a' })

    const info = w.find('dl').text()
    for (const value of ['Siswa a', '0099', '7A', '88', '1 dari 2']) {
      expect(info).toContain(value)
    }
    expect(
      w
        .findAll('[data-slot="card"] [data-slot="card-title"]')
        .map((t) => t.text()),
    ).toEqual(
      expect.arrayContaining([
        'Data Siswa',
        'Nilai Mata Pelajaran',
        'Kokurikuler',
        'Ekstrakurikuler',
        'Kepribadian',
        'Ketidakhadiran',
        'Catatan Wali Kelas',
      ]),
    )
  })

  it('shows the extracurriculars as a table, even when empty', async () => {
    const { w } = await mountAt({ grade: 'g7', classroom: 'c7a', student: 'a' })

    const heads = w.findAll('th').map((th) => th.text())
    expect(heads).toEqual(
      expect.arrayContaining(['Ekstrakurikuler', 'Predikat', 'Deskripsi']),
    )
    expect(w.text()).toContain('Belum ada nilai ekstrakurikuler.')
  })

  it('shows the achievements read-only and leaves them out of the saved record', async () => {
    const { w } = await mountAt({ grade: 'g7', classroom: 'c7a', student: 'a' })
    expect(w.text()).toContain('Juara MTQ')

    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()

    expect(saveData.mock.calls.at(-1)?.[1][0]).not.toHaveProperty(
      'achievements',
    )
  })

  it('rates three personality aspects and saves the parent response', async () => {
    const { w } = await mountAt({ grade: 'g7', classroom: 'c7a', student: 'a' })
    const labels = w.findAll('label').map((l) => l.text())

    expect(labels).toEqual(
      expect.arrayContaining(['Ibadah', 'Akhlak', 'Kerajinan']),
    )
    expect(w.text()).toContain('Menjaga lisan, sikap, dan perbuatan')
    for (const gone of ['Kedisiplinan', 'Kerapihan', 'Kebersihan']) {
      expect(labels).not.toContain(gone)
    }

    await w
      .find('textarea[aria-label="Tanggapan orang tua/wali"]')
      .setValue('Siap membimbing')
    await flushPromises()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()

    expect(saveData.mock.calls.at(-1)?.[1][0]).toMatchObject({
      parentNote: 'Siap membimbing',
    })
  })
})
