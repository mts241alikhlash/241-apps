// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

vi.mock('@/features/lookup/semester', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: { data: [{ id: 'sem-1', isActive: true }] },
    }),
  },
}))

const api = vi.hoisted(() => ({
  list: vi.fn(),
  scores: vi.fn(),
  save: vi.fn(),
}))
vi.mock('../api/extracurricularApi', () => ({ extracurricularApi: api }))

import ExtracurricularScoreView from './ExtracurricularScoreView.vue'

const member = {
  enrollmentId: 'e1',
  studentName: 'Ahmad',
  studentNis: '001',
  studentNisn: '0099',
  studentGender: 'MALE',
  classroomCode: '7A',
  gradeName: 'Kelas 7',
  grade: 'B',
  description: null,
}

async function mountAt(query: Record<string, string>, canManage: boolean) {
  api.list.mockResolvedValue({
    data: {
      data: [
        {
          id: 'ex-1',
          name: 'Pramuka',
          memberCount: 1,
          scoredCount: 1,
          canManage,
        },
      ],
    },
  })
  api.scores.mockResolvedValue({ data: { data: [{ ...member }] } })
  api.save.mockResolvedValue({ data: { data: [{ ...member }] } })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/extracurricular/scores', component: ExtracurricularScoreView },
    ],
  })
  await router.push({ path: '/extracurricular/scores', query })
  await router.isReady()
  const w = mount(ExtracurricularScoreView, {
    global: { plugins: [router, createPinia()] },
    attachTo: document.body,
  })
  await flushPromises()
  return w
}

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('ExtracurricularScoreView', () => {
  it('lists extracurriculars with members and scored counts', async () => {
    const w = await mountAt({}, true)
    expect(w.text()).toContain('Pramuka')
    expect(w.text()).toContain('1 siswa')
    expect(w.text()).toContain('1/1')
  })

  it('shows a non-supervisor the grades read-only, with no save button', async () => {
    const w = await mountAt({ extracurricular: 'ex-1' }, false)
    expect(w.find('input').attributes('disabled')).toBeDefined()
    expect(w.findAll('button').some((b) => b.text() === 'Simpan')).toBe(false)
  })

  it('lists members with predicate and description, no numeric score', async () => {
    const w = await mountAt({ extracurricular: 'ex-1' }, true)
    const heads = w.findAll('th').map((th) => th.text())
    expect(heads).toEqual([
      'No',
      'NIS',
      'NISN',
      'Nama Siswa',
      'Tingkat',
      'Kelas',
      'L/P',
      'Predikat',
      'Deskripsi',
    ])
    expect(w.find('tbody').text()).toContain('0099')
    expect(w.find('tbody').text()).toContain('L')
  })

  it('confirms before saving predicate and description for the term', async () => {
    const w = await mountAt({ extracurricular: 'ex-1' }, true)
    await w.find('input').setValue('Aktif berlatih')
    await flushPromises()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()
    expect(api.save).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Konfirmasi Simpan Nilai')

    const confirm = [
      ...document.querySelectorAll('[role="dialog"] button'),
    ].find((b) => b.textContent?.trim() === 'Simpan') as HTMLButtonElement
    confirm.click()
    await flushPromises()

    expect(api.save).toHaveBeenCalledWith(
      'ex-1',
      [{ enrollmentId: 'e1', grade: 'B', description: 'Aktif berlatih' }],
      'sem-1',
    )
  })
})
