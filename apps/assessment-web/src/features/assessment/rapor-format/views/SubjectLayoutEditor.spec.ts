// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { Select } from '@mts241alikhlash/ui/select'
import SubjectLayoutEditor from './SubjectLayoutEditor.vue'
import { classroomApi } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'
import { raporFormatApi } from '../api/raporFormatApi'

describe('SubjectLayoutEditor', () => {
  it('loads the grade layout, edits a group and saves it', async () => {
    vi.spyOn(classroomApi, 'getClassrooms').mockResolvedValue({
      data: {
        data: [
          {
            id: 'c7a',
            gradeId: 'g7',
            grade: { id: 'g7', name: 'VII', level: 7, isActive: true },
          },
        ],
        meta: {},
      },
    } as never)
    vi.spyOn(subjectApi, 'getSubjects').mockResolvedValue({
      data: {
        data: [
          { id: 'mtk', name: 'Matematika', code: 'MTK' },
          { id: 'tafsir', name: 'Tafsir', code: 'TFS' },
        ],
        meta: {},
      },
    } as never)
    vi.spyOn(raporFormatApi, 'getLayout').mockResolvedValue({
      data: {
        data: {
          entries: [
            {
              subjectId: 'tafsir',
              groupCode: 'SHARIAH',
              parentLabel: 'Al-Quran',
              sortOrder: 1,
            },
          ],
        },
      },
    } as never)
    const save = vi
      .spyOn(raporFormatApi, 'saveLayout')
      .mockResolvedValue({ data: { data: { entries: [] } } } as never)

    const wrapper = mount(SubjectLayoutEditor)
    await flushPromises()

    const selects = wrapper.findAllComponents(Select)
    selects[0]?.vm.$emit('update:modelValue', 'g7')
    await flushPromises()

    expect(wrapper.text()).toContain("Al-Ulum Asy-Syar'iyyah")
    expect(wrapper.text()).toContain('Program Unggulan')

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Ubah')
      ?.trigger('click')
    await flushPromises()

    const rowSelects = wrapper.findAllComponents(Select)
    rowSelects[2]?.vm.$emit('update:modelValue', 'NATURAL_SCIENCES')
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Simpan')
      ?.trigger('click')
    await flushPromises()

    expect(save).toHaveBeenCalledWith('g7', [
      {
        subjectId: 'tafsir',
        groupCode: 'SHARIAH',
        parentLabel: 'Al-Quran',
        sortOrder: 1,
      },
      {
        subjectId: 'mtk',
        groupCode: 'NATURAL_SCIENCES',
        parentLabel: null,
        sortOrder: 2,
      },
    ])
    expect(wrapper.text()).toContain('Susunan Bidang Kajian tersimpan.')
  })
})
