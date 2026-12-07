import { Injectable, Logger } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { ISchoolProfileLookupPort } from '../../../../platform/school-profile/school-profile.port.js'
import type { LookupContextResult } from '../../../domain/lookup.types.js'

@Injectable()
export class GetLookupContextUseCase {
  private readonly logger = new Logger(GetLookupContextUseCase.name)

  constructor(
    private readonly academicLookup: IAcademicLookupPort,
    private readonly schoolProfileLookup: ISchoolProfileLookupPort,
  ) {}

  async execute(): Promise<LookupContextResult> {
    const [academicResult, profileResult] = await Promise.allSettled([
      this.academicLookup.getActiveAcademicYear(),
      this.schoolProfileLookup.getProfile(),
    ])

    let degraded = false

    let activeAcademicYearName: string | null = null
    if (academicResult.status === 'fulfilled') {
      activeAcademicYearName = academicResult.value?.name ?? null
    } else {
      degraded = true
      this.logger.warn(
        `Academic year lookup failed: ${String(academicResult.reason)}`,
      )
    }

    let schoolProfile: LookupContextResult['schoolProfile'] = null
    if (profileResult.status === 'fulfilled') {
      schoolProfile = profileResult.value
    } else {
      degraded = true
      this.logger.warn(
        `School profile lookup failed: ${String(profileResult.reason)}`,
      )
    }

    return {
      activeAcademicYearName,
      schoolProfile,
      degraded,
    }
  }
}
