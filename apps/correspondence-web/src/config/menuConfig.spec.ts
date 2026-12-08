import { readFileSync } from 'node:fs'
import path from 'node:path'
import { computed, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { useMenuVisibility } from '@mts241alikhlash/web-shared/composables/useMenuVisibility'
import en from '@/i18n/locales/en'
import id from '@/i18n/locales/id'
import { menuSections } from './menuConfig'

function catalogPermissionCodes(): Set<string> {
  const catalogPath = path.resolve(
    import.meta.dirname,
    '../../../../services/identity-service/src/access-control/permission/constants/permission-codes.constants.ts',
  )
  const source = readFileSync(catalogPath, 'utf8')
  return new Set(
    [...source.matchAll(/code:\s*'([a-z0-9.-]+)'/g)].map((m) => m[1]),
  )
}

function visibleItems(permissions: string[], roles: string[] = []) {
  const { filteredSections } = useMenuVisibility(menuSections, {
    roles: ref(roles),
    permissions: ref(permissions),
  })
  return computed(() =>
    filteredSections.value.flatMap((section) =>
      section.items.flatMap((item) => item.items ?? [item]),
    ),
  ).value
}

function visibleUrls(permissions: string[], roles: string[] = []) {
  return visibleItems(permissions, roles).map((item) => item.url)
}

function resolveLocaleLabel(obj: unknown, key: string): string {
  const value = key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return (acc as Record<string, unknown>)[part]
    }
    return undefined
  }, obj)
  return typeof value === 'string' ? value : ''
}

describe('correspondence menuConfig', () => {
  it('declares permissions registered in the identity-service catalog on every menu item', () => {
    const catalog = catalogPermissionCodes()

    for (const section of menuSections) {
      for (const item of section.items) {
        const codes = [
          ...(item.requiredPermission ? [item.requiredPermission] : []),
          ...(item.requiredAnyPermission ?? []),
        ]
        expect(
          codes.length,
          `${item.title} must declare permission`,
        ).toBeGreaterThan(0)
        for (const code of codes) {
          expect(
            catalog.has(code),
            `${item.title} permission ${code} missing from catalog`,
          ).toBe(true)
        }
      }
    }
  })

  it('shows only Disposisi Saya for read-own/update-own staff and full menu for correspondence roles', () => {
    expect(
      visibleUrls(['correspondence-letters.read'], ['STUDENT_AFFAIRS_STAFF']),
    ).toEqual(['/', '/outgoing'])
    expect(
      visibleUrls(['correspondence-incoming.read'], ['ADMINISTRATION_STAFF']),
    ).toEqual(['/', '/incoming'])
    expect(
      visibleUrls(
        ['correspondence-letters.read', 'correspondence-incoming.read'],
        ['ADMINISTRATION_STAFF'],
      ),
    ).toEqual(['/', '/outgoing', '/incoming'])

    const selfServiceItems = visibleItems(
      [
        'correspondence-dispositions.read-own',
        'correspondence-dispositions.update-own',
      ],
      ['EMPLOYEE'],
    )
    expect(selfServiceItems.map((item) => item.url)).toEqual([
      '/my-dispositions',
    ])
    expect(
      selfServiceItems.map((item) => resolveLocaleLabel(id, item.title)),
    ).toEqual(['Disposisi Saya'])

    expect(
      visibleUrls(
        [
          'correspondence-letters.read',
          'correspondence-categories.read',
          'correspondence-settings.read',
        ],
        ['HEAD_OF_ADMINISTRATION'],
      ),
    ).toEqual(['/', '/outgoing', '/templates', '/settings'])
    expect(visibleUrls(['students.read-own'], ['STUDENT'])).toEqual([])
  })

  it('keeps every menu label at most 26 characters in both locales', () => {
    for (const key of menuSections.flatMap((section) => [
      section.label,
      ...section.items.flatMap((item) => [
        item.title,
        ...(item.items ?? []).map((sub) => sub.title),
      ]),
    ])) {
      const idLabel = resolveLocaleLabel(id, key)
      const enLabel = resolveLocaleLabel(en, key)
      expect(idLabel, `id missing ${key}`).not.toBe('')
      expect(enLabel, `en missing ${key}`).not.toBe('')
      expect(idLabel.length, `${key} exceeds 26 chars`).toBeLessThanOrEqual(26)
    }

    for (const key of [
      'dashboard',
      'outgoing',
      'incoming',
      'myDispositions',
      'templates',
      'settings',
    ] as const) {
      expect(id.menu[key].length).toBeLessThanOrEqual(26)
    }
  })
})
