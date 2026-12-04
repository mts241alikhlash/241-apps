import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  getRoster: vi.fn().mockResolvedValue({ data: { data: { items: [] } } }),
  bulkUpsertScores: vi.fn().mockResolvedValue({}),
  bulkUpsertAssignedScores: vi.fn().mockResolvedValue({}),
}))
vi.mock('../api/studentScoreApi', () => ({ studentScoreApi: api }))
vi.mock('@mts241alikhlash/platform/auth', () => ({
  useRoleGuard: () => ({ can: () => false }),
}))

import { studentScoreService } from './studentScoreService'

const row = (
  enrollmentId: string,
  score: number | null,
  adjustedScore: number | null,
) => ({
  enrollmentId,
  nis: enrollmentId,
  studentName: `Siswa ${enrollmentId}`,
  scoreId: null,
  score,
  adjustedScore,
  note: null,
})

describe('studentScoreService.saveRoster', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('saves a changed score as a change, an emptied one as back to the original', async () => {
    await studentScoreService.saveRoster('item-1', [
      row('a', 60, 82),
      row('b', 75, null),
      row('c', null, null),
      { ...row('d', 50, null), hadAdjustment: true },
    ])

    expect(api.bulkUpsertAssignedScores).toHaveBeenCalledWith({
      assessmentItemId: 'item-1',
      records: [
        { enrollmentId: 'a', adjustedScore: 82, note: undefined },
        { enrollmentId: 'b', score: 75, note: undefined },
        { enrollmentId: 'd', adjustedScore: null, note: undefined },
      ],
    })
  })
})
