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
vi.mock('@/features/lookup/teaching-assignment', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadAssignments: vi.fn().mockResolvedValue({
    rows: [
      assignment('ta-7a', 'c7a', '7A', 'g7', 7),
      assignment('ta-8a', 'c8a', '8A', 'g8', 8),
    ],
    total: 2,
  }),
}))

const dialogStub = (name: string) =>
  defineComponent({
    name,
    props: {
      open: Boolean,
      teachingAssignmentId: String,
      kind: String,
      title: String,
    },
    setup: (props) => () =>
      props.open
        ? h(
            'div',
            { 'data-dialog': name },
            `${props.teachingAssignmentId} ${props.kind ?? ''}`,
          )
        : null,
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
        ActionCell: true,
        RdmFillDialog: dialogStub('RdmFillDialog'),
        ScoreExchangeDialog: dialogStub('ScoreExchangeDialog'),
      },
    },
  })
  await flushPromises()
  return w
}

const firstRow = (w: ReturnType<typeof mount>) =>
  w
    .find('tbody tr')
    .findAll('td')
    .map((td) => td.text())

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ScoreExportView', () => {
  it('sums grades, classes and students per subject', async () => {
    const w = await mountAt('sumatif')
    expect(firstRow(w)).toEqual(
      expect.arrayContaining([
        'Matematika',
        '2 tingkat',
        '2 kelas',
        '58 siswa',
      ]),
    )
  })

  it('opens the system import/export for a daily-score class', async () => {
    const w = await mountAt('sumatif', { subject: 'mtk', grade: 'g7' })
    await w.find('tbody tr').trigger('click')
    await flushPromises()
    expect(w.find('[data-dialog="ScoreExchangeDialog"]').text()).toBe('ta-7a')
    expect(w.find('[data-dialog="RdmFillDialog"]').exists()).toBe(false)
  })

  it('opens the template fill for an exam class', async () => {
    const w = await mountAt('sas', { subject: 'mtk', grade: 'g8' })
    await w.find('tbody tr').trigger('click')
    await flushPromises()
    expect(w.find('[data-dialog="RdmFillDialog"]').text()).toBe('ta-8a sas')
    expect(w.find('[data-dialog="ScoreExchangeDialog"]').exists()).toBe(false)
  })
})
