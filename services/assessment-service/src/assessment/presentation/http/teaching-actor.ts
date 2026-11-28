import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { TeachingActor } from '../../application/teaching-actor.js'

const MANAGE_ALL_PERMISSION = 'student-scores.manage'
const BREAK_GLASS_ROLE = 'SUPER_ADMIN'

export function teachingActorOf(user: AuthenticatedUser): TeachingActor {
  const permissions =
    (user as AuthenticatedUser & { permissions?: string[] }).permissions ?? []
  return {
    userId: user.id,
    manageAll:
      user.roles.includes(BREAK_GLASS_ROLE) ||
      permissions.includes(MANAGE_ALL_PERMISSION),
  }
}
