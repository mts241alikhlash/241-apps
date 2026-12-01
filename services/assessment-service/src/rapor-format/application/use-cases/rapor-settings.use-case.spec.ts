import { defaultRaporFormatSettings } from './rapor-settings.use-case.js'

describe('defaultRaporFormatSettings', () => {
  it('keeps only a four step conduct scale aligned with the passing score', () => {
    const settings = defaultRaporFormatSettings()

    expect(settings).not.toHaveProperty('subjectScale')
    expect(
      settings.conductScale.map((band) => [
        band.minScore,
        band.letter,
        band.label,
      ]),
    ).toEqual([
      [90, 'A', 'Sangat Baik'],
      [80, 'B', 'Baik'],
      [70, 'C', 'Cukup'],
      [0, 'D', 'Kurang'],
    ])
  })
})
