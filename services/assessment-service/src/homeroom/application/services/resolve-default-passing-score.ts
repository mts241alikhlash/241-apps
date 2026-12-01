import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { DEFAULT_PASSING_SCORE } from '../../../report-card/constants/report-card.constants.js'

export async function resolveDefaultPassingScore(
  academic: IAcademicLookupPort,
): Promise<number> {
  const setting = await academic.findSetting()
  return setting?.defaultPassingScore ?? DEFAULT_PASSING_SCORE
}
