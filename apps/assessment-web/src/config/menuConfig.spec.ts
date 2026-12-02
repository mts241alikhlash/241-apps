import { describe, expect, it } from 'vitest'
import { menuSections } from './menuConfig'

describe('menuConfig', () => {
  it('puts extracurricular scores under an Ekstrakurikuler group', () => {
    const items = menuSections.flatMap((section) => section.items)
    const group = items.find((entry) => entry.key === 'extracurricular')

    expect(group?.title).toBe('menu.extracurricular')
    expect(group?.items).toEqual([
      expect.objectContaining({
        title: 'menu.extracurricularScores',
        url: '/extracurricular/scores',
        requiredPermission: 'extracurricular-scores.read',
      }),
    ])
    expect(items.some((entry) => entry.key === 'extracurricular-scores')).toBe(
      false,
    )
  })

  it('groups the rapor pages under one Rapor menu', () => {
    const rapor = menuSections
      .flatMap((section) => section.items)
      .find((entry) => entry.key === 'rapor')

    expect(rapor?.items?.map((entry) => entry.url)).toEqual([
      '/assessment/weights',
      '/report-card/final-scores',
      '/report-card',
      '/report-card/print',
    ])
    const settings = menuSections
      .flatMap((section) => section.items)
      .find((entry) => entry.key === 'settings')
    expect(settings?.items).toContainEqual(
      expect.objectContaining({
        title: 'menu.raporFormatSettings',
        url: '/settings/report-card',
        requiredPermission: 'report-cards.update',
      }),
    )
  })
})
