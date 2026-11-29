import { Logger } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'

export interface HomeroomSigner {
  name: string | null
  niat: string | null
}

const logger = new Logger('ResolveHomeroomSigner')

export async function resolveHomeroomSigner(
  academic: IAcademicLookupPort,
  profiles: IProfileLookupPort,
  classroomId: string,
  semesterId: string,
  fallback: HomeroomSigner,
): Promise<HomeroomSigner> {
  try {
    const supervisor = await academic.findHomeroomSupervisor(
      classroomId,
      semesterId,
    )
    if (!supervisor) return fallback
    const [profile] = await profiles.findByUserIds([supervisor.userId])
    return profile ? { name: profile.name, niat: null } : fallback
  } catch (error) {
    logger.warn(
      `Homeroom teacher lookup failed for classroom ${classroomId}; using settings`,
      error instanceof Error ? error.stack : undefined,
    )
    return fallback
  }
}
