// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  getAccount: vi.fn(),
  push: vi.fn(),
}))
vi.mock('../api/rdmApi', () => ({ rdmApi: api }))

import RdmPushDialog from './RdmPushDialog.vue'

const reply = (data: unknown) => Promise.resolve({ data: { data } })
const verified = {
  configured: true,
  username: 'guru',
  verifiedAt: '2026-12-12T08:00:00Z',
}
const RESEND =
  'Nilai sudah dikirim di RDM. Kirim ulang akan mengembalikan capaian yang diedit di RDM ke capaian otomatis.'

async function open() {
  const w = mount(RdmPushDialog, {
    props: {
      open: false,
      teachingAssignmentId: 'ta-1',
      title: 'Informatika · IX-A',
    },
    global: {
      stubs: {
        RdmAccountCard: defineComponent({
          emits: ['saved'],
          setup:
            (_, { emit }) =>
            () =>
              h(
                'button',
                { 'data-card': '', onClick: () => emit('saved', verified) },
                'kartu akun',
              ),
        }),
      },
    },
    attachTo: document.body,
  })
  await w.setProps({ open: true })
  await flushPromises()
  return w
}

const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (b) => b.textContent?.trim() === label,
  )!
const text = () => document.body.textContent ?? ''

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('RdmPushDialog', () => {
  it('pushes after confirmation and reports the written count and unsent changes', async () => {
    api.getAccount.mockReturnValue(reply(verified))
    api.push.mockReturnValue(
      reply({
        status: 'SUCCESS',
        step: null,
        message: 'Nilai terkirim ke RDM',
        written: 27,
        unsentChanges: true,
        differences: [],
      }),
    )
    await open()

    expect(text()).toContain(
      'Kirim nilai yang sudah dikirim ke wali kelas ke RDM?',
    )
    button('Kirim').click()
    await flushPromises()

    expect(api.push).toHaveBeenCalledWith('ta-1', false)
    expect(text()).toContain('Terkirim ke RDM: 27 nilai')
    expect(text()).toContain(
      'Ada perubahan nilai yang belum dikirim ke wali kelas; RDM berisi nilai yang terakhir dikirim.',
    )
  })

  it('asks before resending scores already sent in RDM', async () => {
    api.getAccount.mockReturnValue(reply(verified))
    api.push
      .mockRejectedValueOnce({
        response: { status: 409, data: { message: RESEND } },
      })
      .mockReturnValueOnce(
        reply({
          status: 'SUCCESS',
          step: null,
          message: 'ok',
          written: 27,
          unsentChanges: false,
          differences: [],
        }),
      )
    await open()

    button('Kirim').click()
    await flushPromises()
    expect(text()).toContain(RESEND)
    expect(button('Batal')).toBeTruthy()

    button('Kirim ulang').click()
    await flushPromises()
    expect(api.push).toHaveBeenLastCalledWith('ta-1', true)
    expect(text()).toContain('Terkirim ke RDM: 27 nilai')
  })

  it('lists report score differences when RDM disagrees', async () => {
    api.getAccount.mockReturnValue(reply(verified))
    api.push.mockReturnValue(
      reply({
        status: 'FAILED',
        step: 'compare',
        message: 'Nilai rapor di RDM berbeda dengan aplikasi untuk 1 siswa',
        written: 0,
        unsentChanges: false,
        differences: [{ studentName: 'Budi', app: 66, rdm: 65 }],
      }),
    )
    await open()

    button('Kirim').click()
    await flushPromises()

    expect(text()).toContain(
      'Nilai rapor di RDM berbeda dengan aplikasi untuk 1 siswa',
    )
    const cells = [...document.querySelectorAll('td')].map((td) =>
      td.textContent?.trim(),
    )
    expect(cells).toEqual(['Budi', '66', '65'])
    expect(
      [...document.querySelectorAll('th')].map((th) => th.textContent?.trim()),
    ).toEqual(['Nama', 'Aplikasi', 'RDM'])
  })

  it('asks for the RDM account first when it is not verified', async () => {
    api.getAccount.mockReturnValue(
      reply({ configured: true, username: null, verifiedAt: null }),
    )
    await open()

    expect(document.querySelector('[data-card]')).toBeTruthy()
    expect(button('Kirim')).toBeUndefined()

    document.querySelector<HTMLButtonElement>('[data-card]')!.click()
    await flushPromises()
    expect(button('Kirim')).toBeTruthy()
  })
})
