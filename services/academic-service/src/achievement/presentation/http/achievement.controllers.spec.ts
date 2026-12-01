import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import { AchievementController } from './achievement.controller.js'
import { AchievementInternalController } from './achievement-internal.controller.js'

const permissionsOf = (method: string): unknown =>
  Reflect.getMetadata(
    PERMISSIONS_KEY,
    (AchievementController.prototype as unknown as Record<string, object>)[
      method
    ],
  )

describe('achievement controllers', () => {
  it.each([
    ['list', 'achievements.read'],
    ['create', 'achievements.create'],
    ['update', 'achievements.update'],
    ['remove', 'achievements.delete'],
  ])('guards %s with %s', (method, permission) => {
    expect(permissionsOf(method)).toEqual([permission])
  })

  it('serves other services only behind the provisioning token', () => {
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AchievementInternalController),
    ).toBe(true)
    expect(
      Reflect.getMetadata('__guards__', AchievementInternalController),
    ).toContain(ProvisioningTokenGuard)
  })
})
