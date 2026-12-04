// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({ members: vi.fn(), saveMembers: vi.fn() }))
vi.mock('../api/extracurricularApi', () => ({ extracurricularApi: api }))
vi.mock('@/features/lookup/classroom', () => ({
  studentEnrollmentApi: {
    getEnrollments: vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            id: 'e1',
            classroomId: 'c7a',
            classroom: { displayName: '7A' },
            student: { nis: '1', user: { profile: { name: 'Budi' } } },
          },
          {
            id: 'e2',
            classroomId: 'c7a',
            classroom: { displayName: '7A' },
            student: { nis: '2', user: { profile: { name: 'Ahmad' } } },
          },
        ],
      },
    }),
  },
}))

import ExtracurricularMembersDialog from './ExtracurricularMembersDialog.vue'

async function open() {
  api.members.mockResolvedValue({ data: { data: ['e1', 'e2'] } })
  api.saveMembers.mockResolvedValue({ data: { data: ['e2'] } })
  const w = mount(ExtracurricularMembersDialog, {
    props: {
      open: false,
      item: { id: 'ex-1', name: 'Pramuka' },
      semesterId: 'sem-1',
    },
    attachTo: document.body,
  })
  await w.setProps({ open: true })
  await flushPromises()
  return w
}

const buttons = () => [...document.querySelectorAll('button')]

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('ExtracurricularMembersDialog', () => {
  it('lists the term members sorted by name, with the class taken from the enrollment', async () => {
    await open()
    const names = [...document.querySelectorAll('li')].map((li) =>
      li.textContent?.replace(/\s+/g, ' ').trim(),
    )
    expect(names).toEqual(['Ahmad · 7A', 'Budi · 7A'])
    expect(api.members).toHaveBeenCalledWith('ex-1', 'sem-1')
  })

  it('saves the members left after removing one', async () => {
    const w = await open()
    buttons()
      .find((b) => b.getAttribute('aria-label') === 'Keluarkan Budi')!
      .click()
    await flushPromises()
    buttons()
      .find((b) => b.textContent?.trim() === 'Simpan')!
      .click()
    await flushPromises()

    expect(api.saveMembers).toHaveBeenCalledWith('ex-1', 'sem-1', ['e2'])
    expect(w.emitted('saved')).toHaveLength(1)
  })
})
