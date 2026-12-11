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
  cocurriculars: [],
  achievements:
    id === 'a'
      ? [
          {
            name: 'Juara MTQ',
            note: 'Juara 1',
            level: 'Kabupaten',
            rank: 'Juara 1',
            field: null,
          },
        ]
      : [],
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

const fixture = vi.hoisted(() => ({
  classrooms: [] as ReturnType<typeof option>[],
}))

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

vi.mock('../../rapor-format/api/raporFormatApi', () => ({
  raporFormatApi: {
    getIdentity: vi
      .fn()
      .mockResolvedValue({ data: { data: { students: [] } } }),
  },
}))

vi.mock('../api/homeroomApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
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
    getClassrooms: vi.fn(() =>
      Promise.resolve({ data: { data: fixture.classrooms } }),
    ),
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

const oneClass = () => {
  fixture.classrooms = [option('c7a', '7A', 'g7', 7)]
}

async function openFirstStudent() {
  oneClass()
  const mounted = await mountAt()
  await mounted.w.find('tbody tr').trigger('click')
  await flushPromises()
  return mounted
}

const saveButton = (w: ReturnType<typeof mount>) =>
  w.findAll('button').find((b) => b.text() === 'Simpan')!

afterEach(() => {
  saveData.mockClear()
  document.body.innerHTML = ''
})

describe('HomeroomDataView', () => {
  it('waits for a class when several are open', async () => {
    fixture.classrooms = [
      option('c7a', '7A', 'g7', 7),
      option('c8a', '8A', 'g8', 8),
    ]
    const { w } = await mountAt()

    expect(w.text()).toContain('Pilih tingkat dan kelas terlebih dahulu.')
  })

  it('picks the only class and opens a student on its own page', async () => {
    oneClass()
    const { w, router } = await mountAt()
    expect(w.find('tbody').text()).toContain('Siswa a')
    expect(w.find('tbody').text()).toContain('Siswa b')

    await w.find('tbody tr').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.student).toBe('a')
    expect(w.text()).toContain('Matematika')
  })

  it('groups the student page in cards, in the rapor order', async () => {
    const { w } = await openFirstStudent()

    const titles = w
      .findAll('[data-slot="card"] [data-slot="card-title"]')
      .map((t) => t.text())
    const order = [
      'Nilai Mata Pelajaran',
      'Kepribadian',
      'Kokurikuler',
      'Ekstrakurikuler',
    ].map((title) => titles.indexOf(title))
    expect(order.every((index) => index >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(w.text()).toContain('Juara MTQ')
  })

  it('shows the kokurikuler and extracurriculars as tables, even when empty', async () => {
    const { w } = await openFirstStudent()
    const heads = w.findAll('th').map((th) => th.text())

    expect(heads).toEqual(
      expect.arrayContaining(['DPL/Panca Cinta', 'Ekstrakurikuler', 'Nilai']),
    )
    expect(w.text()).toContain('Belum ada nilai kokurikuler.')
    expect(w.text()).toContain('Belum ada nilai ekstrakurikuler.')
  })

  it('lists the achievements read-only with level and rank', async () => {
    const { w } = await openFirstStudent()
    const heads = w.findAll('th').map((th) => th.text())

    expect(heads).toEqual(
      expect.arrayContaining(['Jenis Prestasi', 'Tingkat', 'Juara']),
    )
    expect(w.text()).toContain('Kabupaten')
  })

  it('rates three personality aspects only', async () => {
    const { w } = await openFirstStudent()
    const labels = w.findAll('label').map((l) => l.text())

    expect(labels).toEqual(
      expect.arrayContaining(['Ibadah', 'Akhlak', 'Kerajinan']),
    )
    for (const gone of ['Kedisiplinan', 'Kerapihan', 'Kebersihan']) {
      expect(labels).not.toContain(gone)
    }
  })

  it('saves the record without the read-only achievements and cocurriculars', async () => {
    const { w } = await openFirstStudent()

    await saveButton(w).trigger('click')
    await flushPromises()

    expect(saveData).toHaveBeenCalledWith(
      'c7a',
      [expect.objectContaining({ enrollmentId: 'a' })],
      'sem-1',
    )
    const saved = saveData.mock.calls.at(-1)?.[1][0]
    expect(saved).not.toHaveProperty('achievements')
    expect(saved).not.toHaveProperty('cocurriculars')
    expect(saved).not.toHaveProperty('parentNote')
  })

  it('sends only the fields the rapor data endpoint accepts', async () => {
    const { w } = await openFirstStudent()

    await saveButton(w).trigger('click')
    await flushPromises()

    const saved = saveData.mock.calls.at(-1)?.[1][0]
    expect(Object.keys(saved).sort()).toEqual(
      [
        'enrollmentId',
        'extracurriculars',
        'worshipConduct',
        'moralConduct',
        'diligence',
        'discipline',
        'neatness',
        'cleanliness',
        'sickDays',
        'excusedDays',
        'absentDays',
        'homeroomNote',
        'cocurricularNote',
        'promotionStatus',
        'promotionTarget',
      ].sort(),
    )
  })
})
