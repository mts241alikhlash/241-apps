// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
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
vi.mock('@/features/lookup/student', () => ({
  studentApi: {
    getStudents: vi.fn(({ classroomId }: { classroomId: string }) =>
      Promise.resolve({
        data: { meta: { total: classroomId === 'c7a' ? 30 : 28 } },
      }),
    ),
  },
}))
const assignment = vi.hoisted(
  () =>
    (
      id: string,
      classroomId: string,
      code: string,
      gradeId: string,
      level: number,
    ) => ({
      id,
      subjectId: 'mtk',
      classroomId,
      passingScore: 75,
      subject: { name: 'Matematika' },
      classroom: { code, gradeId, grade: { name: `Kelas ${level}`, level } },
    }),
)
const fixture = vi.hoisted(() => ({
  rows: [] as ReturnType<typeof assignment>[],
}))
vi.mock('@/features/lookup/teaching-assignment', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadAssignments: vi.fn(() =>
    Promise.resolve({ rows: fixture.rows, total: fixture.rows.length }),
  ),
}))

const dialogStub = (name: string) =>
  defineComponent({
    name,
    props: {
      teachingAssignmentId: String,
      kind: String,
    },
    setup: (props) => () =>
      h(
        'div',
        { 'data-panel': name },
        `${props.teachingAssignmentId} ${props.kind ?? ''}`.trim(),
      ),
  })

import ScoreExportView from './ScoreExportView.vue'

async function mountAt(
  exportKind: 'sumatif' | 'sas',
  query: Record<string, string> = {},
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/ekspor', component: ScoreExportView, meta: { exportKind } },
    ],
  })
  await router.push({ path: '/ekspor', query })
  await router.isReady()
  const w = mount(ScoreExportView, {
    global: {
      plugins: [router, createPinia()],
      stubs: {
        RdmFillPanel: dialogStub('RdmFillPanel'),
        RdmImportPanel: dialogStub('RdmImportPanel'),
        ScoreSheetExportPanel: dialogStub('ScoreSheetExportPanel'),
      },
    },
  })
  await flushPromises()
  return w
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ScoreExportView', () => {
  it('orders the grades by level and waits for a class and subject', async () => {
    fixture.rows = [
      assignment('ta-8a', 'c8a', '8A', 'g8', 8),
      assignment('ta-7a', 'c7a', '7A', 'g7', 7),
    ]
    const w = await mountAt('sumatif')
    const vm = w.vm as unknown as { gradeOptions: { value: string }[] }
    expect(vm.gradeOptions.map((option) => option.value)).toEqual(['g7', 'g8'])
    expect(w.text()).toContain(
      'Pilih tingkat, kelas, dan mata pelajaran terlebih dahulu.',
    )
    expect(w.find('[data-panel]').exists()).toBe(false)
  })

  it('opens the system import for the only daily-score class', async () => {
    fixture.rows = [assignment('ta-7a', 'c7a', '7A', 'g7', 7)]
    const w = await mountAt('sumatif')
    expect(w.find('[data-panel="RdmImportPanel"]').text()).toBe('ta-7a')
    expect(w.find('[data-panel="RdmFillPanel"]').exists()).toBe(false)
  })

  it('opens the template fill for the only exam class', async () => {
    fixture.rows = [assignment('ta-8a', 'c8a', '8A', 'g8', 8)]
    const w = await mountAt('sas')
    expect(w.find('[data-panel="RdmFillPanel"]').text()).toBe('ta-8a sas')
    expect(w.find('[data-panel="RdmImportPanel"]').exists()).toBe(false)
  })
})
