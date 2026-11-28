import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { teachingActorOf } from './teaching-actor.js'

function userWith(roles: string[], permissions: string[]): AuthenticatedUser {
  return { id: 'user-1', roles, permissions } as unknown as AuthenticatedUser
}

describe('teachingActorOf', () => {
  it('gives a plain teacher no bypass', () => {
    expect(
      teachingActorOf(
        userWith(['TEACHER'], ['student-scores.manage-assigned']),
      ),
    ).toEqual({ userId: 'user-1', manageAll: false })
  })

  it('gives a score manager (admin, operator) the bypass', () => {
    expect(
      teachingActorOf(userWith(['ADMIN'], ['student-scores.manage'])).manageAll,
    ).toBe(true)
  })

  it('gives SUPER_ADMIN the bypass by role', () => {
    expect(teachingActorOf(userWith(['SUPER_ADMIN'], [])).manageAll).toBe(true)
  })
})
