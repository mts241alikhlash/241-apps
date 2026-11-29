import { describe, expect, it } from 'vitest'
import { menuSections } from './menuConfig'

describe('menuConfig', () => {
  it('lists the rapor format settings for users who can update report cards', () => {
    const item = menuSections
      .flatMap((section) => section.items)
      .find((entry) => entry.key === 'rapor-format-settings')

    expect(item).toMatchObject({
      title: 'menu.raporFormatSettings',
      url: '/pengaturan/rapor',
      requiredPermission: 'report-cards.update',
    })
  })
})
