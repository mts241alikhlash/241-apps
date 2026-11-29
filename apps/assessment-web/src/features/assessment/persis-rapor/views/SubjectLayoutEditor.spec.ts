// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import SubjectLayoutEditor from './SubjectLayoutEditor.vue'
import { classroomApi } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'
import { persisRaporApi } from '../api/persisRaporApi'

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
    vi.spyOn(persisRaporApi, 'getLayout').mockResolvedValue({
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
      .spyOn(persisRaporApi, 'saveLayout')
      .mockResolvedValue({ data: { data: { entries: [] } } } as never)

    const wrapper = mount(SubjectLayoutEditor)
    await flushPromises()
    await wrapper.find('select[aria-label="Pilih kelas"]').setValue('g7')
    await flushPromises()

    const tafsirGroup = wrapper.find(
      'select[aria-label="Bidang Kajian Tafsir"]',
    ).element as HTMLSelectElement
    expect(tafsirGroup.value).toBe('SHARIAH')

    await wrapper
      .find('select[aria-label="Bidang Kajian Matematika"]')
      .setValue('NATURAL_SCIENCES')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Simpan Bidang Kajian')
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
