import type { PrismaService } from '../../core/database/prisma.service.js'
import {
  COCURRICULAR_LEVEL_WORDS,
  type CocurricularLevel,
} from '../cocurricular.constants.js'

export interface RaporCocurricular {
  dimension: string
  level: CocurricularLevel
  predicate: string
  description: string
}

export async function cocurricularsByEnrollment(
  prisma: PrismaService,
  classroomId: string,
  semesterId: string,
  enrollmentIds: string[],
): Promise<Map<string, RaporCocurricular[]>> {
  const result = new Map<string, RaporCocurricular[]>()
  const activities = await prisma.cocurricularActivity.findMany({
    where: { classroomId, semesterId, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  })
  if (activities.length === 0) return result
  const scores = await prisma.cocurricularScore.findMany({
    where: {
      activityId: { in: activities.map((a) => a.id) },
      enrollmentId: { in: enrollmentIds },
    },
  })
  const scoreOf = new Map(
    scores.map((s) => [`${s.activityId}:${s.enrollmentId}`, s.level]),
  )
  for (const enrollmentId of enrollmentIds) {
    const rows: RaporCocurricular[] = []
    for (const activity of activities) {
      const level = scoreOf.get(`${activity.id}:${enrollmentId}`)
      if (!level) continue
      rows.push({
        dimension: activity.dimension,
        level: level as CocurricularLevel,
        predicate: COCURRICULAR_LEVEL_WORDS[level as CocurricularLevel],
        description: activity.description,
      })
    }
    result.set(enrollmentId, rows)
  }
  return result
}
