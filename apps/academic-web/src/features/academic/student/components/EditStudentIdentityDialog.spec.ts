// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  getStudent: vi.fn(),
  save: vi.fn().mockResolvedValue({ success: true }),
}))
vi.mock('../api/studentApi', () => ({
  studentApi: { getStudent: api.getStudent },
}))
vi.mock('../composables/useStudent', () => ({
  useStudent: () => ({ isSaving: false, saveStudent: api.save }),
}))

import EditStudentIdentityDialog from './EditStudentIdentityDialog.vue'

async function open(student: object) {
  api.getStudent.mockResolvedValue({ data: { data: student } })
  const wrapper = mount(EditStudentIdentityDialog, {
    props: { open: false, studentId: 's1', grades: [] },
    attachTo: document.body,
  })
  await wrapper.setProps({ open: true })
  await flushPromises()
  return wrapper
}

const submit = async () => {
  document.querySelector('form')!.dispatchEvent(new Event('submit'))
  await vi.waitFor(() => expect(api.save).toHaveBeenCalled())
}

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('EditStudentIdentityDialog', () => {
  it('loads the stored biodata and saves it back', async () => {
    await open({
      nis: '1',
      nisn: '2',
      childOrder: 2,
      siblingCount: 3,
      familyStatus: 'BIOLOGICAL',
      previousSchoolName: 'SD Contoh',
      previousSchoolNpsn: '20200001',
      previousSchoolAddress: 'Jl. Contoh',
      admittedAt: '2026-07-13T00:00:00.000Z',
      admittedGradeId: 'g7',
    })
    await submit()

    expect(api.getStudent).toHaveBeenCalledWith('s1')
    expect(api.save).toHaveBeenCalledWith('s1', {
      nis: '1',
      nisn: '2',
      childOrder: 2,
      siblingCount: 3,
      familyStatus: 'BIOLOGICAL',
      previousSchoolName: 'SD Contoh',
      previousSchoolNpsn: '20200001',
      previousSchoolAddress: 'Jl. Contoh',
      admittedAt: '2026-07-13',
      admittedGradeId: 'g7',
    })
  })

  it('sends empty biodata as null', async () => {
    await open({ nis: '1', nisn: '2' })
    await submit()

    expect(api.save).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({
        childOrder: null,
        familyStatus: null,
        previousSchoolName: null,
        admittedAt: null,
        admittedGradeId: null,
      }),
    )
  })
})
