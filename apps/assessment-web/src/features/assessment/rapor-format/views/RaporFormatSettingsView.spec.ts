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

  it('shows the stored subject predicate bands as detail', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()

    expect(wrapper.text()).toContain('Pengaturan Rapor')
    expect(wrapper.text()).toContain('Baik Sekali')
    expect(wrapper.text()).toContain('Kurang')
    expect(wrapper.find('input[type="number"]').exists()).toBe(false)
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
    const ubah = wrapper
      .findAll('button')
      .filter((button) => button.text() === 'Ubah')
    await ubah[1]?.trigger('click')
    await wrapper.find('input[type="number"]').setValue('90')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Simpan')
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
