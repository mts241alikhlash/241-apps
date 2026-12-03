import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@mts241alikhlash/web-shared/utils/api', () => ({
  default: { get: mocks.get },
}))

import { agendaService } from './agendaService'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('agendaService.upcoming', () => {
  it('asks the portal for the nearest upcoming activities', async () => {
    const item = {
      id: 'a1',
      title: 'Pembagian rapor',
      location: 'Aula',
      startTime: '2026-12-20T01:00:00.000Z',
    }
    mocks.get.mockResolvedValue({ data: { data: [item], meta: {} } })

    await expect(agendaService.upcoming(3)).resolves.toEqual([item])
    expect(mocks.get).toHaveBeenCalledWith('/portal/public/agenda', {
      params: { scope: 'upcoming', limit: 3 },
    })
  })

  it('shows nothing when the portal cannot be reached', async () => {
    mocks.get.mockRejectedValue(new Error('offline'))

    await expect(agendaService.upcoming(3)).resolves.toEqual([])
  })
})
