// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

const { hasPermissionMock } = vi.hoisted(() => ({
  hasPermissionMock: vi.fn(() => true),
}))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({ hasPermission: hasPermissionMock }),
  useRoleGuard: () => ({ can: hasPermissionMock }),
}))

vi.mock('@/features/lookup/semester', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            id: 's1',
            academicYearId: 'ay-1',
            typeId: 't-1',
            type: { id: 't-1', name: 'ODD' },
            isActive: true,
            academicYear: { id: 'ay-1', name: '2026/2027' },
          },
        ],
      },
    }),
  },
}))

import HomeroomLeggerView from './HomeroomLeggerView.vue'
import { homeroomApi } from '../api/homeroomApi'

function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/class-teacher/my-ledger', component: HomeroomLeggerView },
    ],
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return mount(HomeroomLeggerView, {
    global: {
      plugins: [createPinia(), router, [VueQueryPlugin, { queryClient }]],
    },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('HomeroomLeggerView', () => {
  it('loads mineOnly classroom legger automatically and prints PDF', async () => {
    const getClassrooms = vi
      .spyOn(homeroomApi, 'getClassrooms')
      .mockResolvedValue({
        data: {
          data: [
            {
              id: 'c1',
              code: '7A',
              name: 'Kelas 7A',
              gradeId: 'g7',
              gradeLevel: 7,
              gradeName: 'Kelas 7',
            },
          ],
        },
      } as never)
    const getLegger = vi.spyOn(homeroomApi, 'getLegger').mockResolvedValue({
      data: {
        data: {
          classroomId: 'c1',
          semesterId: 's1',
          subjects: [{ subjectId: 'm', name: 'Matematika', code: null }],
          students: [
            {
              enrollmentId: 'e1',
              studentName: 'Ali',
              studentNis: '001',
              scores: { m: 85 },
              total: 85,
              average: 85,
              rank: 1,
              absence: { sickDays: 1, excusedDays: 0, absentDays: 2 },
            },
          ],
        },
      },
    } as never)
    const downloadLeggerPdf = vi
      .spyOn(homeroomApi, 'downloadLeggerPdf')
      .mockResolvedValue({ data: new Blob(['pdf']) } as never)
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null)
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:legger'),
    })

    const wrapper = mountView()
    await flushPromises()

    expect(getClassrooms).toHaveBeenCalledWith('s1', { mineOnly: true })
    expect(getLegger).toHaveBeenCalledWith('c1', 's1')
    expect(wrapper.find('thead').text()).toContain('Matematika')
    const cells = wrapper.findAll('tbody tr td').map((td) => td.text())
    expect(cells).toEqual([
      '1',
      'Ali',
      '85,00',
      '85,00',
      '85,00',
      '1',
      '1',
      '0',
      '2',
    ])

    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(downloadLeggerPdf).toHaveBeenCalledWith('c1', 's1')
    expect(openSpy).toHaveBeenCalledWith('blob:legger', '_blank', 'noopener')
  })
})
