import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import {
  PERMISSIONS_ANY_KEY,
  PERMISSIONS_KEY,
} from '@mts241alikhlash/nest-core/access-control'
import { ExtracurricularController } from './extracurricular.controller.js'
import { ExtracurricularInternalController } from './extracurricular-internal.controller.js'

const permissionsOf = (method: string, key = PERMISSIONS_KEY): unknown =>
  Reflect.getMetadata(
    key,
    (ExtracurricularController.prototype as unknown as Record<string, object>)[
      method
    ],
  )

describe('extracurricular controllers', () => {
  it.each([
    ['list', 'extracurriculars.read'],
    ['create', 'extracurriculars.manage'],
    ['update', 'extracurriculars.manage'],
    ['remove', 'extracurriculars.manage'],
  ])('guards %s with %s', (method, permission) => {
    expect(permissionsOf(method)).toEqual([permission])
  })

  it.each([
    ['members', 'extracurriculars.read'],
    ['saveMembers', 'extracurriculars.manage'],
  ])('opens %s to %s or a supervisor', (method, permission) => {
    expect(permissionsOf(method, PERMISSIONS_ANY_KEY)).toEqual([
      permission,
      'extracurricular-members.manage',
    ])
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
