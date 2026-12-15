import type { PrismaService } from '../../core/database/prisma.service.js'
import {
  COCURRICULAR_LEVELS,
  COCURRICULAR_LEVEL_WORDS,
  type CocurricularLevel,
} from '../cocurricular.constants.js'

export interface RaporCocurricular {
  dimension: string
  level: CocurricularLevel
  predicate: string
  description: string
}

function isLevel(value: unknown): value is CocurricularLevel {
  return (
    typeof value === 'string' &&
    (COCURRICULAR_LEVELS as readonly string[]).includes(value)
  )
}

export async function cocurricularsByEnrollment(
  prisma: PrismaService,
  classroomId: string,
  semesterId: string,
  enrollmentIds: string[],
): Promise<Map<string, RaporCocurricular[]>> {
  const result = new Map<string, RaporCocurricular[]>()
  const activities = await prisma.cocurricularActivity.findMany({
    where: {
      classroomId,
      semesterId,
      submittedAt: { not: null },
      deletedAt: null,
    },
    orderBy: { createdAt: 'asc' },
  })
  if (activities.length === 0) return result
  for (const enrollmentId of enrollmentIds) {
    const rows: RaporCocurricular[] = []
    for (const activity of activities) {
      const snapshot =
        activity.submittedScores &&
        typeof activity.submittedScores === 'object' &&
        !Array.isArray(activity.submittedScores)
          ? (activity.submittedScores as Record<string, unknown>)
          : null
      const level = snapshot?.[enrollmentId]
      if (!isLevel(level)) continue
      rows.push({
        dimension: activity.dimension,
        level,
        predicate: COCURRICULAR_LEVEL_WORDS[level],
        description: activity.description,
      })
    }
    result.set(enrollmentId, rows)
  }
  return result
}
