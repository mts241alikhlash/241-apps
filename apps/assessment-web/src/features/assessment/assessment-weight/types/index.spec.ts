import { describe, expect, it } from 'vitest'
import { toSumatifShares, toWeightRows } from '.'

describe('Sumatif shares', () => {
  it('reads Sumatif without a per-type split as no shares', () => {
    expect(
      toSumatifShares([
        { type: 'DAILY', weight: 60 },
        { type: 'FINAL', weight: 40 },
      ]),
    ).toEqual({ DAILY: 0, ASSIGNMENT: 0, PRACTICAL: 0, MIDTERM: 0 })
  })

  it('reads each type as its share of Sumatif', () => {
    expect(
      toSumatifShares([
        { type: 'DAILY', weight: 30 },
        { type: 'MIDTERM', weight: 30 },
        { type: 'ASSIGNMENT', weight: 0 },
        { type: 'FINAL', weight: 40 },
      ]),
    ).toEqual({ DAILY: 50, ASSIGNMENT: 0, PRACTICAL: 0, MIDTERM: 50 })
  })

  it('stores Sumatif on Harian when no share is set', () => {
    expect(
      toWeightRows(
        { SUMATIF: 60, FINAL: 40 },
        { DAILY: 0, ASSIGNMENT: 0, PRACTICAL: 0, MIDTERM: 0 },
      ),
    ).toEqual([
      { type: 'DAILY', weight: 60 },
      { type: 'FINAL', weight: 40 },
    ])
  })

  it('splits Sumatif by share and keeps a type at 0', () => {
    expect(
      toWeightRows(
        { SUMATIF: 60, FINAL: 40 },
        { DAILY: 50, ASSIGNMENT: 0, PRACTICAL: 0, MIDTERM: 50 },
      ),
    ).toEqual([
      { type: 'DAILY', weight: 30 },
      { type: 'ASSIGNMENT', weight: 0 },
      { type: 'PRACTICAL', weight: 0 },
      { type: 'MIDTERM', weight: 30 },
      { type: 'FINAL', weight: 40 },
    ])
  })
})
