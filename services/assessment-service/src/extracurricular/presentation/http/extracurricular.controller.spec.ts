import 'reflect-metadata'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import { ExtracurricularScoreController } from './extracurricular.controller.js'

const permissionsOf = (method: string): unknown =>
  Reflect.getMetadata(
    PERMISSIONS_KEY,
    (
      ExtracurricularScoreController.prototype as unknown as Record<
        string,
        object
      >
    )[method],
  )

describe('ExtracurricularScoreController', () => {
  it.each([
    ['list', 'extracurricular-scores.read'],
    ['scores', 'extracurricular-scores.read'],
    ['save', 'extracurricular-scores.manage'],
  ])('guards %s with %s', (method, permission) => {
    expect(permissionsOf(method)).toEqual([permission])
  })
})
