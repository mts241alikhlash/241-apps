import { describe, expect, it } from 'vitest'
import { menuSections } from './menuConfig'

describe('menuConfig', () => {
  it('groups the rapor pages under one Rapor menu', () => {
    const rapor = menuSections
      .flatMap((section) => section.items)
      .find((entry) => entry.key === 'rapor')

    expect(rapor?.items?.map((entry) => entry.url)).toEqual([
      '/pengaturan/rapor',
      '/settings/rdm',
      '/rapor/nilai-akhir',
      '/wali-kelas/rapor',
      '/wali-kelas/legger',
      '/report-card',
    ])
    const item = rapor?.items?.find(
      (entry) => entry.url === '/pengaturan/rapor',
    )

    expect(item).toMatchObject({
      title: 'menu.raporFormatSettings',
      url: '/pengaturan/rapor',
      requiredPermission: 'report-cards.update',
    })
  })
})
