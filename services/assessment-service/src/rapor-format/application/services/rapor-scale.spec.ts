import { DEFAULT_CONDUCT_SCALE } from '../../constants/rapor-format.constants.js'
import { bandForScore } from './rapor-scale.js'

describe('bandForScore', () => {
  it.each([
    [100, 'A', 'Sangat Baik'],
    [90, 'A', 'Sangat Baik'],
    [89.99, 'B', 'Baik'],
    [80, 'B', 'Baik'],
    [79.99, 'C', 'Cukup'],
    [70, 'C', 'Cukup'],
    [69.99, 'D', 'Kurang'],
    [0, 'D', 'Kurang'],
  ])('maps conduct score %s to %s %s', (score, letter, label) => {
    const band = bandForScore(score, DEFAULT_CONDUCT_SCALE)
    expect([band.letter, band.label]).toEqual([letter, label])
  })

  it('reads bands in any stored order', () => {
    const shuffled = [...DEFAULT_CONDUCT_SCALE].reverse()
    expect(bandForScore(95, shuffled).letter).toBe('A')
  })
})
