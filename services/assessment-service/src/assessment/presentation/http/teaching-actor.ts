import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { TeachingActor } from '../../application/teaching-actor.js'

export function teachingActorOf(user: AuthenticatedUser): TeachingActor {
  const { permissions = [] } = user as AuthenticatedUser & {
    permissions?: string[]
  }
  return {
    userId: user.id,
    manageAll: permissions.includes('student-scores.manage'),
  }
}
