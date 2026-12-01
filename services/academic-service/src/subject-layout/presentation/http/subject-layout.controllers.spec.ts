import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import { SubjectLayoutController } from './subject-layout.controller.js'
import { SubjectLayoutInternalController } from './subject-layout-internal.controller.js'

describe('subject layout controllers', () => {
  it.each([
    ['list', 'subjects.read'],
    ['replace', 'subjects.update'],
  ])('guards %s with %s', (method, permission) => {
    expect(
      Reflect.getMetadata(
        PERMISSIONS_KEY,
        (
          SubjectLayoutController.prototype as unknown as Record<string, object>
        )[method],
      ),
    ).toEqual([permission])
  })

  it('serves other services only behind the provisioning token', () => {
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, SubjectLayoutInternalController),
    ).toBe(true)
    expect(
      Reflect.getMetadata('__guards__', SubjectLayoutInternalController),
    ).toContain(ProvisioningTokenGuard)
  })
})
