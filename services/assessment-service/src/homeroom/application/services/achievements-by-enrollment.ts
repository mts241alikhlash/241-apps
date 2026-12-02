import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'

export interface RaporAchievement {
  name: string
  note: string
  level: string | null
  rank: string | null
  field: string | null
}

export async function achievementsByEnrollment(
  academic: IAcademicLookupPort,
  semesterId: string,
  enrollmentIds: string[],
): Promise<Map<string, RaporAchievement[]>> {
  const grouped = new Map<string, RaporAchievement[]>()
  for (const row of await academic.listAchievements(
    semesterId,
    enrollmentIds,
  )) {
    const list = grouped.get(row.enrollmentId) ?? []
    list.push({
      name: row.name,
      note:
        [row.rank, row.levelName, row.fieldName].filter(Boolean).join(' · ') ||
        '-',
      level: row.levelName,
      rank: row.rank,
      field: row.fieldName,
    })
    grouped.set(row.enrollmentId, list)
  }
  return grouped
}
