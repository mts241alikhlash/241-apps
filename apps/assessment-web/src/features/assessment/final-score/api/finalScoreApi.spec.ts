import { describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@mts241alikhlash/web-shared/utils/api', () => ({ default: { post } }))

import { finalScoreApi } from './finalScoreApi'

describe('finalScoreApi.submit', () => {
  it('posts an empty JSON object, which the server accepts as a body', async () => {
    await finalScoreApi.submit('c1', 's1', 'sem-1')

    expect(post).toHaveBeenCalledWith(
      '/final-scores/classrooms/c1/subjects/s1/submissions',
      {},
      { params: { semesterId: 'sem-1' } },
    )
  })
})
