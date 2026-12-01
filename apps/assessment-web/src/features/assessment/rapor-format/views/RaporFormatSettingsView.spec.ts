// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { DatePicker } from '@mts241alikhlash/ui'
import RaporFormatSettingsView from './RaporFormatSettingsView.vue'
import { raporFormatApi } from '../api/raporFormatApi'

const settings = {
  printPlace: 'Bandung',
  printDate: '2026-12-19',
  conductScale: [
    { minScore: 90, letter: 'A', label: 'Sangat Baik' },
    { minScore: 0, letter: 'D', label: 'Kurang' },
  ],
}

describe('RaporFormatSettingsView', () => {
  it('shows only the conduct bands, since subjects follow the passing score', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()

    expect(wrapper.text()).toContain('Predikat sikap dan ekstrakurikuler')
    expect(wrapper.text()).toContain('Sangat Baik')
    expect(wrapper.text()).not.toContain('Predikat mata pelajaran')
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
    await wrapper.find('input[type="number"]').setValue('92')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Simpan')
      ?.trigger('click')
    await flushPromises()

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        conductScale: expect.arrayContaining([
          expect.objectContaining({ minScore: 92, letter: 'A' }),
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

  it('edits the print date with the shared date picker', async () => {
    vi.spyOn(raporFormatApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(RaporFormatSettingsView)
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Ubah')
      ?.trigger('click')

    expect(wrapper.findComponent(DatePicker).props('modelValue')).toBe(
      '2026-12-19',
    )
    expect(wrapper.find('input[type="date"]').exists()).toBe(false)
  })
})
