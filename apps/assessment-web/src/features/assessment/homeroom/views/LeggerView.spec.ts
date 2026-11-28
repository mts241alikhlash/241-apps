// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import LeggerView from './LeggerView.vue'
import { homeroomApi } from '../api/homeroomApi'

describe('LeggerView', () => {
  it('renders each student with scores, average and rank', async () => {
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
    const wrapper = mount(LeggerView)
    await flushPromises()

    const cells = wrapper.findAll('tbody tr td').map((td) => td.text())
    expect(cells).toEqual(['1', 'Ali', '80', '80', '80', '1', '1', '0', '2'])
    expect(wrapper.find('thead').classes()).toContain('sticky')
  })
})
