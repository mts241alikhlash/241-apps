// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

const score = vi.hoisted(
  () =>
    (
      id: string,
      eventId: string,
      examType: string,
      classroomId: string,
      value: number,
      examTitle = 'Ujian',
    ) => ({
      id,
      examSessionId: `ses-${id}`,
      studentId: `stu-${id}`,
      studentName: `Siswa ${id}`,
      studentNis: id,
      subjectId: 'mtk',
      gradeId: 'g7',
      classroomId,
      classroomName: null,
      semesterId: 'sem-1',
      examTitle,
      eventId,
      eventName: eventId === 'ev-asts' ? 'ASTS Ganjil' : 'ASAS Ganjil',
      examType,
      rawScore: value,
      maxScore: 100,
      score: value,
      gradedAt: '2026-11-20T00:00:00.000Z',
    }),
)

const fixture = vi.hoisted(() => ({
  rows: [] as ReturnType<typeof score>[],
}))

vi.mock('../composables/useScoreList', async () => {
  const { ref: r } = await import('vue')
  return {
    useScoreList: () => ({
      scores: r(fixture.rows),
      loading: r(false),
      listError: r(null),
      refresh: vi.fn(),
    }),
  }
})
vi.mock('@/features/lookup/semester', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  semesterApi: {
    getSemesters: vi
      .fn()
      .mockResolvedValue({ data: { data: [{ id: 'sem-1', isActive: true }] } }),
  },
}))
vi.mock('@/features/lookup/classroom', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  classroomApi: {
    getClassrooms: vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            id: 'c7a',
            code: '7A',
            gradeId: 'g7',
            grade: { id: 'g7', name: 'Kelas 7', level: 7 },
          },
          {
            id: 'c7b',
            code: '7B',
            gradeId: 'g7',
            grade: { id: 'g7', name: 'Kelas 7', level: 7 },
          },
        ],
      },
    }),
  },
}))
vi.mock('@/features/lookup/subject', () => ({
  subjectApi: {
    getSubjects: vi.fn().mockResolvedValue({
      data: { data: [{ id: 'mtk', name: 'Matematika' }] },
    }),
  },
}))
vi.mock('@/features/lookup/student', () => ({
  studentApi: {
    getStudents: vi
      .fn()
      .mockResolvedValue({ data: { data: [], meta: { total: 0 } } }),
  },
}))
const adjustmentsApi = vi.hoisted(() => ({
  getAdjustments: vi.fn(),
  saveAdjustments: vi.fn().mockResolvedValue({}),
}))
vi.mock('../api/examScoreApi', () => ({ examScoreApi: adjustmentsApi }))
vi.mock('@mts241alikhlash/platform/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSsoApps: () => ({ apps: ref([]), load: vi.fn() }),
}))

import ScoreListView from './ScoreListView.vue'

async function mountAt(query: Record<string, string> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/exam-score', component: ScoreListView }],
  })
  await router.push({ path: '/exam-score', query })
  await router.isReady()
  const w = mount(ScoreListView, {
    global: { plugins: [router, createPinia()], stubs: { ActionCell: true } },
  })
  await flushPromises()
  return w
}

const firstCells = (w: ReturnType<typeof mount>) =>
  w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ScoreListView', () => {
  it('orders the periods ASTS before ASAS and waits for a choice', async () => {
    fixture.rows = [
      score('1', 'ev-asas', 'FINAL', 'c7a', 90),
      score('2', 'ev-asts', 'MIDTERM', 'c7a', 80),
    ]
    const w = await mountAt()
    const vm = w.vm as unknown as {
      periodOptions: { value: string; label: string }[]
    }
    expect(vm.periodOptions.map((option) => option.label)).toEqual([
      'ASTS Ganjil',
      'ASAS Ganjil',
    ])
    expect(w.text()).toContain(
      'Pilih periode, tingkat, kelas, dan mata pelajaran terlebih dahulu.',
    )
  })

  it('picks the only choices and keeps a makeup score inside its period', async () => {
    fixture.rows = [
      score('2', 'ev-asts', 'MIDTERM', 'c7a', 80),
      score('3', 'ev-asts', 'MIDTERM', 'c7a', 70, 'Ujian (Susulan)'),
    ]
    const w = await mountAt()
    const text = w.find('tbody').text()
    expect(text).toContain('Siswa 2')
    expect(text).toContain('Siswa 3')
    expect(firstCells(w)[0]).toHaveLength(8)
  })

  it('changes a score over the sent one and saves it for the whole class', async () => {
    fixture.rows = [
      score('1', 'ev-asas', 'FINAL', 'c7a', 60),
      score('2', 'ev-asas', 'FINAL', 'c7a', 90),
    ]
    adjustmentsApi.getAdjustments.mockResolvedValue({
      data: {
        data: {
          canEdit: true,
          rows: [
            {
              enrollmentId: 'e-1',
              studentId: 'stu-1',
              originalScore: 60,
              adjustedScore: null,
            },
            {
              enrollmentId: 'e-2',
              studentId: 'stu-2',
              originalScore: 90,
              adjustedScore: 95,
            },
          ],
        },
      },
    })
    const w = await mountAt()
    expect(adjustmentsApi.getAdjustments).toHaveBeenCalledWith({
      classroomId: 'c7a',
      subjectId: 'mtk',
      semesterId: 'sem-1',
      examTitle: 'Ujian',
      eventName: 'ASAS Ganjil',
      examType: 'FINAL',
    })
    expect(firstCells(w)[1]).toContain('Nilai diubah')

    await w
      .findAll('button')
      .find((b) => b.text() === 'Ubah')!
      .trigger('click')
    await w.find('input[aria-label="Nilai ubah Siswa 1"]').setValue('78')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()

    expect(adjustmentsApi.saveAdjustments).toHaveBeenCalledWith(
      expect.objectContaining({ classroomId: 'c7a', examType: 'FINAL' }),
      [
        { studentId: 'stu-1', adjustedScore: 78 },
        { studentId: 'stu-2', adjustedScore: 95 },
      ],
    )
  })
})
