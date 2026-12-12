// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  pushAll: vi.fn(),
  pushStatus: vi.fn(),
}))
vi.mock('../api/rdmApi', () => ({ rdmApi: api }))
vi.mock('@/features/lookup/semester', () => ({
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: {
        data: [
          { id: 'sem-0', isActive: false },
          { id: 'sem-1', isActive: true },
        ],
      },
    }),
  },
}))

import RdmPushAllView from './RdmPushAllView.vue'

const row = (id: string, lastPush: unknown = null) => ({
  teachingAssignmentId: id,
  className: 'IX-A',
  subjectName: `Mapel ${id}`,
  teacherName: 'Noval',
  accountVerified: true,
  hasSnapshot: true,
  lastPush,
})
const pushed = (batchId: string) => ({
  status: 'SUCCESS',
  step: null,
  message: 'Nilai terkirim ke RDM',
  batchId,
  createdAt: '2026-12-12T09:00:00.000Z',
})
const reply = (data: unknown) => Promise.resolve({ data: { data } })

afterEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('RdmPushAllView', () => {
  it('lists class-subjects of the active semester', async () => {
    api.pushStatus.mockReturnValue(reply([row('a', pushed('old'))]))
    const w = mount(RdmPushAllView)
    await flushPromises()

    expect(api.pushStatus).toHaveBeenCalledWith('sem-1')
    const headers = w.findAll('th').map((th) => th.text())
    expect(headers).toEqual([
      'Kelas',
      'Mapel',
      'Guru',
      'Akun RDM',
      'Snapshot',
      'Terakhir dikirim',
    ])
    expect(w.text()).toContain('Mapel a')
    expect(w.text()).toContain('Berhasil')
  })

  it('starts a batch with the resend choice and polls until every row is done', async () => {
    vi.useFakeTimers()
    api.pushStatus
      .mockReturnValueOnce(reply([row('a'), row('b')]))
      .mockReturnValueOnce(reply([row('a', pushed('batch-1')), row('b')]))
      .mockReturnValue(
        reply([row('a', pushed('batch-1')), row('b', pushed('batch-1'))]),
      )
    api.pushAll.mockReturnValue(reply({ batchId: 'batch-1' }))
    const w = mount(RdmPushAllView)
    await flushPromises()

    await w.find('button[role="checkbox"]').trigger('click')
    const start = w.findAll('button').find((b) => b.text() === 'Kirim semua')!
    await start.trigger('click')
    await flushPromises()
    expect(api.pushAll).toHaveBeenCalledWith('sem-1', true)

    await vi.advanceTimersByTimeAsync(3000)
    await vi.advanceTimersByTimeAsync(3000)
    const calls = api.pushStatus.mock.calls.length
    await vi.advanceTimersByTimeAsync(9000)
    expect(api.pushStatus.mock.calls.length).toBe(calls)
    expect(w.text()).toContain(
      'Kirim ulang yang sudah terkirim (capaian yang diedit di RDM kembali otomatis)',
    )
  })
})
