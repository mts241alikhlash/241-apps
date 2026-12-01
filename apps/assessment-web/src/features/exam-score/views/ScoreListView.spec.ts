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

vi.mock('../composables/useScoreList', async () => {
  const { ref: r } = await import('vue')
  return {
    useScoreList: () => ({
      scores: r([
        score('1', 'ev-asas', 'FINAL', 'c7a', 90),
        score('2', 'ev-asts', 'MIDTERM', 'c7a', 80),
        score('3', 'ev-asts', 'MIDTERM', 'c7a', 70, 'Ujian (Susulan)'),
        score('4', 'ev-asts', 'MIDTERM', 'c7b', 60),
      ]),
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
  it('opens on periods, ASTS before ASAS', async () => {
    const w = await mountAt()
    const rows = firstCells(w)
    expect(rows.map((r) => r.find((c) => c.includes('Ganjil')))).toEqual([
      'ASTS Ganjil',
      'ASAS Ganjil',
    ])
  })

  it('keeps a makeup score inside its period, down to the class students', async () => {
    const w = await mountAt({
      period: 'ev-asts',
      subject: 'mtk',
      grade: 'g7',
      classroom: 'c7a',
    })
    const text = w.find('tbody').text()
    expect(text).toContain('Siswa 2')
    expect(text).toContain('Siswa 3')
    expect(text).not.toContain('Siswa 1')
    expect(text).not.toContain('Siswa 4')
  })
})
