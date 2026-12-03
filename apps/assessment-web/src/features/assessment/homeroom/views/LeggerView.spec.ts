// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@mts241alikhlash/web-shared/utils/api', () => ({ default: { get } }))

import LeggerView from './LeggerView.vue'
import { homeroomApi } from '../api/homeroomApi'

describe('LeggerView', () => {
  it('renders each student with scores, average and rank', async () => {
    get.mockResolvedValue({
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
    })
    vi.spyOn(homeroomApi, 'getClassrooms').mockResolvedValue({
      data: { data: [{ id: 'c1', code: '7A', name: 'Kelas 7A' }] },
    } as never)
    vi.spyOn(homeroomApi, 'getLegger').mockResolvedValue({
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
              scores: { m: 80 },
              total: 80,
              average: 80,
              rank: 1,
              absence: { sickDays: 1, excusedDays: 0, absentDays: 2 },
            },
          ],
        },
      },
    } as never)

    vi.stubGlobal('location', { ...window.location, search: '?classroomId=c1' })
    const wrapper = mount(LeggerView, {
      global: { plugins: [createPinia()] },
    })
    await flushPromises()

    expect(homeroomApi.getLegger).toHaveBeenCalledWith('c1', 's1')
    const cells = wrapper.findAll('tbody tr td').map((td) => td.text())
    expect(cells).toEqual([
      '1',
      'Ali',
      '80,00',
      '80,00',
      '80,00',
      '1',
      '1',
      '0',
      '2',
    ])
    expect(wrapper.find('thead').text()).toContain('Matematika')
  })
})
