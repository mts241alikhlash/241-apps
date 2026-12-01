// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import RaporFormatSettingsView from './RaporFormatSettingsView.vue'
import { raporFormatApi } from '../api/raporFormatApi'

const settings = {
  printPlace: 'Bandung',
  printDate: '2026-12-19',
  subjectScale: [
    { minScore: 86, letter: 'A', label: 'Baik Sekali' },
    { minScore: 0, letter: 'D', label: 'Kurang' },
  ],
  conductScale: [{ minScore: 0, letter: 'D', label: 'Sangat Kurang' }],
}

describe('RaporFormatSettingsView', () => {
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

  it('asks only for the print place and date, not the signers', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()

    expect(wrapper.text()).toContain('Tempat cetak')
    expect(wrapper.text()).toContain('Bandung')
    expect(wrapper.text()).toContain('19 Desember 2026')
    for (const gone of ['Mudir', 'NIAT', 'Wali Kelas']) {
      expect(wrapper.text()).not.toContain(gone)
    }
  })
})
