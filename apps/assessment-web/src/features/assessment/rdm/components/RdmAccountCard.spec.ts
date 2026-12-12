// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  getAccount: vi.fn(),
  saveAccount: vi.fn(),
}))
vi.mock('../api/rdmApi', () => ({ rdmApi: api }))
vi.mock('vue-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import RdmAccountCard from './RdmAccountCard.vue'

const reply = (data: unknown) => Promise.resolve({ data: { data } })

afterEach(() => vi.clearAllMocks())

describe('RdmAccountCard', () => {
  it('shows an unverified account and saves after the test login', async () => {
    api.getAccount.mockReturnValue(
      reply({ configured: true, username: null, verifiedAt: null }),
    )
    api.saveAccount.mockReturnValue(
      reply({
        configured: true,
        username: 'guru.inf',
        verifiedAt: '2026-12-12T08:00:00.000Z',
      }),
    )
    const w = mount(RdmAccountCard)
    await flushPromises()

    expect(w.text()).toContain('Akun RDM saya')
    expect(w.text()).toContain('Belum terverifikasi')

    await w.find('input[name="rdm-username"]').setValue(' guru.inf ')
    await w.find('input[name="rdm-password"]').setValue('rahasia')
    await w.find('form').trigger('submit')
    await flushPromises()

    expect(api.saveAccount).toHaveBeenCalledWith({
      username: 'guru.inf',
      password: 'rahasia',
    })
    expect(w.text()).toContain('Terverifikasi 12 Des 2026')
    expect(
      (w.find('input[name="rdm-password"]').element as HTMLInputElement).value,
    ).toBe('')
    expect(w.emitted('saved')).toHaveLength(1)
  })

  it('shows the RDM refusal message', async () => {
    api.getAccount.mockReturnValue(
      reply({ configured: true, username: 'guru.inf', verifiedAt: null }),
    )
    api.saveAccount.mockRejectedValue({
      response: {
        status: 400,
        data: { message: 'RDM: Username dan password tidak sesuai.' },
      },
    })
    const w = mount(RdmAccountCard)
    await flushPromises()

    await w.find('input[name="rdm-password"]').setValue('salah')
    await w.find('form').trigger('submit')
    await flushPromises()

    expect(w.text()).toContain('RDM: Username dan password tidak sesuai.')
    expect(w.emitted('saved')).toBeUndefined()
  })
})
