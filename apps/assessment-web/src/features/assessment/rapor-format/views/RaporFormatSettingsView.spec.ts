// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import RaporFormatSettingsView from './RaporFormatSettingsView.vue'
import { raporFormatApi } from '../api/raporFormatApi'
import { classroomApi } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'

const settings = {
  schoolAddress: 'Jl. Contoh',
  principalName: 'Mudir',
  principalNiat: '001',
  homeroomName: null,
  homeroomNiat: null,
  subjectScale: [
    { minScore: 86, letter: 'A', label: 'Baik Sekali' },
    { minScore: 0, letter: 'D', label: 'Kurang' },
  ],
  conductScale: [{ minScore: 0, letter: 'D', label: 'Sangat Kurang' }],
}

describe('RaporFormatSettingsView', () => {
  beforeEach(() => {
    vi.spyOn(classroomApi, 'getClassrooms').mockResolvedValue({
      data: { data: [], meta: {} },
    } as never)
    vi.spyOn(subjectApi, 'getSubjects').mockResolvedValue({
      data: { data: [], meta: {} },
    } as never)
  })

  it('shows the stored subject predicate bands', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()

    const band = wrapper.find(
      'input[aria-label="Predikat mata pelajaran nilai minimum 1"]',
    )
    expect(band.element).toHaveProperty('value', '86')
    expect(wrapper.text()).toContain('Pengaturan Rapor')
  })

  it('saves the edited settings', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)
    const save = vi
      .spyOn(raporFormatApi, 'saveSettings')
      .mockResolvedValue({ data: { data: settings } } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()
    await wrapper
      .find('input[aria-label="Predikat mata pelajaran nilai minimum 1"]')
      .setValue('90')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Simpan')
      ?.trigger('click')
    await flushPromises()

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        subjectScale: expect.arrayContaining([
          expect.objectContaining({ minScore: 90, letter: 'A' }),
        ]),
      }),
    )
  })
})
