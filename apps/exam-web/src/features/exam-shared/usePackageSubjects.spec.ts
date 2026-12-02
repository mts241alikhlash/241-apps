// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'

const { loadPackages, getSubjects } = vi.hoisted(() => ({
  loadPackages: vi.fn(),
  getSubjects: vi.fn(),
}))

vi.mock('@/features/exam-schedule/services/examScheduleService', () => ({
  examScheduleService: { loadPackages },
}))
vi.mock('@/features/lookup/subject', () => ({
  subjectApi: { getSubjects },
}))

import { usePackageSubjects } from './usePackageSubjects'

describe('usePackageSubjects', () => {
  it('names an offline schedule from its subject id when there is no package', async () => {
    loadPackages.mockResolvedValue([{ id: 'p1', subjectId: 's-math' }])
    getSubjects.mockResolvedValue({
      data: [
        { id: 's-math', name: 'Matematika' },
        { id: 's-tafsir', name: "Tafsir Al-Qur'an" },
      ],
    })
    let subjectOf!: ReturnType<typeof usePackageSubjects>['subjectOf']
    const wrapper = mount(
      defineComponent({
        setup() {
          subjectOf = usePackageSubjects().subjectOf
          return () => null
        },
      }),
    )
    await flushPromises()

    expect(subjectOf('p1', 'UAS Matematika Kelas 7')).toBe('Matematika')
    expect(subjectOf(null, null, 's-tafsir')).toBe("Tafsir Al-Qur'an")
    expect(subjectOf(null, null)).toBe('-')
    wrapper.unmount()
  })
})
