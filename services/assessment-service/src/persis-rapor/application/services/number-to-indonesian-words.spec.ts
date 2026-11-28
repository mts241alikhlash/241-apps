import { numberToIndonesianWords } from './number-to-indonesian-words.js'

describe('numberToIndonesianWords', () => {
  it.each([
    [0, 'nol'],
    [1, 'satu'],
    [7, 'tujuh'],
    [10, 'sepuluh'],
    [11, 'sebelas'],
    [14, 'empat belas'],
    [20, 'dua puluh'],
    [21, 'dua puluh satu'],
    [78, 'tujuh puluh delapan'],
    [90, 'sembilan puluh'],
    [99, 'sembilan puluh sembilan'],
    [100, 'seratus'],
  ])('spells %i as "%s"', (value, words) => {
    expect(numberToIndonesianWords(value)).toBe(words)
  })

  it('rounds half up before spelling a decimal score', () => {
    expect(numberToIndonesianWords(77.5)).toBe('tujuh puluh delapan')
  })

  it('refuses values outside 0-100', () => {
    expect(() => numberToIndonesianWords(101)).toThrow(RangeError)
    expect(() => numberToIndonesianWords(-1)).toThrow(RangeError)
  })
})
