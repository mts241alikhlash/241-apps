// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue({}),
  update: vi.fn().mockResolvedValue({}),
}))
vi.mock('../api/extracurricularApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  extracurricularApi: api,
}))

import ExtracurricularFormDialog from './ExtracurricularFormDialog.vue'

async function open(item: object | null) {
  const w = mount(ExtracurricularFormDialog, {
    props: { open: false, item: item as never, employees: [] },
    attachTo: document.body,
  })
  await w.setProps({ open: true })
  await flushPromises()
  return w
}

const nameInput = () =>
  document.querySelector<HTMLInputElement>('input[maxlength="100"]')!
const submit = async () => {
  document.querySelector('form')!.dispatchEvent(new Event('submit'))
  await flushPromises()
}

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('ExtracurricularFormDialog', () => {
  it('refuses an empty name without calling the api', async () => {
    await open(null)
    await submit()
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain(
        'Nama ekstrakurikuler wajib diisi',
      ),
    )
    expect(api.create).not.toHaveBeenCalled()
  })

  it('creates with a trimmed name and no supervisor', async () => {
    const w = await open(null)
    nameInput().value = '  Pramuka '
    nameInput().dispatchEvent(new Event('input'))
    await flushPromises()
    await submit()
    await vi.waitFor(() =>
      expect(api.create).toHaveBeenCalledWith({
        name: 'Pramuka',
        description: null,
        supervisorEmployeeId: null,
        schedules: [],
      }),
    )
    expect(w.emitted('saved')).toHaveLength(1)
  })

  it('updates an existing extracurricular keeping its schedules', async () => {
    await open({
      id: 'ex-1',
      name: 'Pramuka',
      description: null,
      supervisorEmployeeId: 'emp-1',
      schedules: [
        {
          dayOfWeek: 6,
          startTime: '14:00',
          endTime: '15:30',
          place: ' Lapangan ',
        },
      ],
    })
    await submit()
    await vi.waitFor(() =>
      expect(api.update).toHaveBeenCalledWith('ex-1', {
        name: 'Pramuka',
        description: null,
        supervisorEmployeeId: 'emp-1',
        schedules: [
          {
            dayOfWeek: 6,
            startTime: '14:00',
            endTime: '15:30',
            place: 'Lapangan',
          },
        ],
      }),
    )
  })

  it('refuses a practice that ends before it starts', async () => {
    await open({
      id: 'ex-1',
      name: 'Pramuka',
      description: null,
      supervisorEmployeeId: null,
      schedules: [
        { dayOfWeek: 6, startTime: '15:30', endTime: '14:00', place: null },
      ],
    })
    await submit()
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain(
        'Jam selesai harus setelah jam mulai.',
      ),
    )
    expect(api.update).not.toHaveBeenCalled()
  })
})
