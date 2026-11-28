import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@mts241alikhlash/web-shared/utils/api'
import { examItemImportApi } from './examItemImportApi'

vi.mock('@mts241alikhlash/web-shared/utils/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

describe('examItemImportApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('unwraps the titles from the response envelope', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { statusCode: 200, message: 'ok', data: { titles: ['ASAS'] } },
    })

    await expect(examItemImportApi.listTitles('ta-1')).resolves.toEqual([
      'ASAS',
    ])
  })

  it('posts the title and assignment to apply and unwraps the result', async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        data: {
          assessmentItemId: 'item-1',
          examTitle: 'ASAS',
          applied: 2,
          unmatched: 0,
        },
      },
    })

    const result = await examItemImportApi.apply('ta-1', 'ASAS')

    expect(api.post).toHaveBeenCalledWith('/exam-item-imports/apply', {
      teachingAssignmentId: 'ta-1',
      examTitle: 'ASAS',
    })
    expect(result.applied).toBe(2)
  })
})
