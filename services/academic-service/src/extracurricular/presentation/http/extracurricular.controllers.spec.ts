import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import { ExtracurricularController } from './extracurricular.controller.js'
import { ExtracurricularInternalController } from './extracurricular-internal.controller.js'

const permissionsOf = (method: string): unknown =>
  Reflect.getMetadata(
    PERMISSIONS_KEY,
    (ExtracurricularController.prototype as unknown as Record<string, object>)[
      method
    ],
  )

describe('extracurricular controllers', () => {
  it.each([
    ['list', 'extracurriculars.read'],
    ['members', 'extracurriculars.read'],
    ['create', 'extracurriculars.manage'],
    ['update', 'extracurriculars.manage'],
    ['remove', 'extracurriculars.manage'],
    ['saveMembers', 'extracurriculars.manage'],
  ])('guards %s with %s', (method, permission) => {
    expect(permissionsOf(method)).toEqual([permission])
  })

  it('serves rosters to other services only behind the provisioning token', () => {
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, ExtracurricularInternalController),
    ).toBe(true)
    expect(
      Reflect.getMetadata('__guards__', ExtracurricularInternalController),
    ).toContain(ProvisioningTokenGuard)
  })
})
