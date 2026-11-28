// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PersisRaporSettingsView from './PersisRaporSettingsView.vue'
import { persisRaporApi } from '../api/persisRaporApi'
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

describe('PersisRaporSettingsView', () => {
  beforeEach(() => {
    vi.spyOn(classroomApi, 'getClassrooms').mockResolvedValue({
      data: { data: [], meta: {} },
    } as never)
    vi.spyOn(subjectApi, 'getSubjects').mockResolvedValue({
      data: { data: [], meta: {} },
    } as never)
  })

  it('shows the stored subject predicate bands', async () => {
    vi.spyOn(persisRaporApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)

    const wrapper = mount(PersisRaporSettingsView)
    await flushPromises()

    const band = wrapper.find(
      'input[aria-label="Predikat mata pelajaran nilai minimum 1"]',
    )
    expect(band.element).toHaveProperty('value', '86')
    expect(wrapper.text()).toContain('Pengaturan Rapor Persis')
  })

  it('saves the edited settings', async () => {
    vi.spyOn(persisRaporApi, 'getSettings').mockResolvedValue({
      data: { data: structuredClone(settings) },
    } as never)
    const save = vi
      .spyOn(persisRaporApi, 'saveSettings')
      .mockResolvedValue({ data: { data: settings } } as never)

    const wrapper = mount(PersisRaporSettingsView)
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
