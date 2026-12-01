// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue({}),
  update: vi.fn().mockResolvedValue({}),
}))
vi.mock('../api/achievementApi', () => ({ achievementApi: api }))
vi.mock('@/features/academic/classroom', () => ({
  studentEnrollmentApi: {
    getEnrollments: vi.fn().mockResolvedValue({ data: { data: [] } }),
  },
}))

import AchievementFormDialog from './AchievementFormDialog.vue'

const item = {
  id: 'a1',
  enrollmentId: 'e1',
  semesterId: 'sem-1',
  name: 'Juara MTQ',
  fieldId: 'f1',
  fieldName: 'Keagamaan',
  levelId: null,
  levelName: null,
  rank: 'Juara 1',
  achievedOn: '2026-11-20',
}

async function open(target: object | null) {
  const w = mount(AchievementFormDialog, {
    props: {
      open: false,
      item: target as never,
      semesterId: 'sem-1',
      classrooms: [],
      fields: [{ id: 'f1', name: 'Keagamaan' }],
      levels: [],
    },
    attachTo: document.body,
  })
  await w.setProps({ open: true })
  await flushPromises()
  return w
}

const submit = async () => {
  document.querySelector('form')!.dispatchEvent(new Event('submit'))
  await flushPromises()
}

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('AchievementFormDialog', () => {
  it('refuses to save without a student and a name', async () => {
    await open(null)
    await submit()

    expect(document.body.textContent).toContain('Siswa wajib dipilih')
    expect(document.body.textContent).toContain('Nama prestasi wajib diisi')
    expect(api.create).not.toHaveBeenCalled()
  })

  it('updates the achievement of the same student and term', async () => {
    const w = await open(item)
    await submit()

    expect(api.update).toHaveBeenCalledWith('a1', {
      enrollmentId: 'e1',
      semesterId: 'sem-1',
      name: 'Juara MTQ',
      fieldId: 'f1',
      levelId: null,
      rank: 'Juara 1',
      achievedOn: '2026-11-20',
    })
    expect(w.emitted('saved')).toHaveLength(1)
  })
})
