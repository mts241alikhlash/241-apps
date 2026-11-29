import { describe, expect, it } from 'vitest'
import { menuSections } from './menuConfig'

describe('menuConfig', () => {
  it('lists the Persis rapor settings for users who can update report cards', () => {
    const item = menuSections
      .flatMap((section) => section.items)
      .find((entry) => entry.key === 'persis-rapor-settings')

    expect(item).toMatchObject({
      title: 'menu.persisRaporSettings',
      url: '/pengaturan/rapor-persis',
      requiredPermission: 'report-cards.update',
    })
  })
})
