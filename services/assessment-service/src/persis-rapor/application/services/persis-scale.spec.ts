import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
} from '../../constants/persis-rapor.constants.js'
import { bandForScore } from './persis-scale.js'

describe('bandForScore', () => {
  it.each([
    [100, 'A', 'Baik Sekali'],
    [86, 'A', 'Baik Sekali'],
    [85.5, 'B', 'Baik'],
    [76, 'B', 'Baik'],
    [75, 'C', 'Cukup'],
    [70, 'C', 'Cukup'],
    [69.99, 'D', 'Kurang'],
    [0, 'D', 'Kurang'],
  ])('maps subject score %s to %s %s', (score, letter, label) => {
    const band = bandForScore(score, DEFAULT_SUBJECT_SCALE)
    expect([band.letter, band.label]).toEqual([letter, label])
  })

  it.each([
    [96, 'Sangat Baik dan Sempurna'],
    [91, 'Baik dan Sempurna'],
    [88, 'Baik Sekali'],
    [81, 'Baik'],
    [77, 'Cukup Baik'],
    [72, 'Sangat Cukup'],
    [68, 'Cukup'],
    [61, 'Cukup Sedang'],
    [57, 'Kurang'],
    [55, 'Sangat Kurang'],
  ])('maps conduct score %s to %s', (score, label) => {
    expect(bandForScore(score, DEFAULT_CONDUCT_SCALE).label).toBe(label)
  })

  it('reads bands in any stored order', () => {
    const shuffled = [...DEFAULT_SUBJECT_SCALE].reverse()
    expect(bandForScore(90, shuffled).letter).toBe('A')
  })
})
