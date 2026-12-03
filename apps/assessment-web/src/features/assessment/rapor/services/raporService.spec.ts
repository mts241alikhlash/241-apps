import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { raporApi } from '../api/raporApi'
import { useRaporStore } from '../stores/raporStore'
import { raporService } from './raporService'

const permissions = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => permissions.codes.includes(code),
  }),
}))

vi.mock('../api/raporApi', () => ({
  raporApi: {
    getRapors: vi.fn(),
    bulkGenerateRapor: vi.fn(),
  },
}))

vi.mock('vue-sonner', () => ({ toast: { error: vi.fn() } }))

describe('raporService.fetchRapors', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.mocked(raporApi.getRapors).mockResolvedValue({
      data: { data: [], meta: { total: 0 } },
    } as never)
    vi.mocked(raporApi.bulkGenerateRapor).mockResolvedValue({} as never)
    const store = useRaporStore()
    store.selectedSemesterId = 'sem-1'
    store.selectedClassroomId = 'cls-1'
  })

  it('refreshes the class before reading it when the user may create cards', async () => {
    permissions.codes = ['report-cards.read', 'report-cards.create']

    await raporService.fetchRapors()

    expect(raporApi.bulkGenerateRapor).toHaveBeenCalledWith({
      classroomId: 'cls-1',
      semesterId: 'sem-1',
    })
    expect(
      vi.mocked(raporApi.bulkGenerateRapor).mock.invocationCallOrder[0],
    ).toBeLessThan(vi.mocked(raporApi.getRapors).mock.invocationCallOrder[0])
  })

  it('only reads for a user who may not create cards', async () => {
    permissions.codes = ['report-cards.read', 'report-cards.publish']

    await raporService.fetchRapors()

    expect(raporApi.bulkGenerateRapor).not.toHaveBeenCalled()
    expect(raporApi.getRapors).toHaveBeenCalledTimes(1)
  })

  it('only reads when several classes are shown', async () => {
    permissions.codes = ['report-cards.read', 'report-cards.create']
    const store = useRaporStore()
    store.selectedClassroomId = null
    store.selectedClassroomIds = ['cls-1', 'cls-2']

    await raporService.fetchRapors()

    expect(raporApi.bulkGenerateRapor).not.toHaveBeenCalled()
  })
})
