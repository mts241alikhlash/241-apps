import { describe, expect, it, vi } from 'vitest'
import { upsertScores } from './prisma-student-score.roster.js'

function fakePrisma() {
  const upsert = vi.fn((args: unknown) => args)
  return {
    upsert,
    prisma: {
      studentScore: { upsert },
      $transaction: vi.fn((queries: unknown[]) => Promise.resolve(queries)),
    } as never,
  }
}

describe('upsertScores', () => {
  it('writes a changed score beside the original and leaves the original alone', async () => {
    const { prisma, upsert } = fakePrisma()

    await upsertScores(
      prisma,
      'item-1',
      [{ enrollmentId: 'e-1', adjustedScore: 80 }],
      null,
      false,
      'user-1',
    )

    const { update } = upsert.mock.calls[0][0] as {
      update: Record<string, unknown>
    }
    expect(update).toMatchObject({ adjustedScore: 80, adjustedById: 'user-1' })
    expect(update.score).toBeUndefined()
  })

  it('never touches a changed score when the original is written again', async () => {
    const { prisma, upsert } = fakePrisma()

    await upsertScores(prisma, 'item-1', [{ enrollmentId: 'e-1', score: 60 }])

    const { update } = upsert.mock.calls[0][0] as {
      update: Record<string, unknown>
    }
    expect(update.score).toBe(60)
    expect(update).not.toHaveProperty('adjustedScore')
    expect(update).not.toHaveProperty('adjustedById')
  })

  it('removes a changed score when it is sent empty', async () => {
    const { prisma, upsert } = fakePrisma()

    await upsertScores(
      prisma,
      'item-1',
      [{ enrollmentId: 'e-1', adjustedScore: null }],
      null,
      false,
      'user-1',
    )

    const { update } = upsert.mock.calls[0][0] as {
      update: Record<string, unknown>
    }
    expect(update).toMatchObject({
      adjustedScore: null,
      adjustedById: null,
      adjustedAt: null,
    })
    expect(update.score).toBeUndefined()
  })
})
