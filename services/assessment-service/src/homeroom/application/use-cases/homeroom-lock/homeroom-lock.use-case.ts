import { BadRequestException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { PublishClassReportCardsUseCase } from '../../../../report-card/application/use-cases/publish-class-report-cards/publish-class-report-cards.use-case.js'
import { UnpublishClassReportCardsUseCase } from '../../../../report-card/application/use-cases/unpublish-class-report-cards/unpublish-class-report-cards.use-case.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../services/homeroom-access.service.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export interface HomeroomLockResult {
  classroomId: string
  semesterId: string
  isLocked: boolean
  total: number
  published: number
  alreadyPublished: number
  withoutScores: number
}

export interface HomeroomUnlockResult {
  classroomId: string
  semesterId: string
  isLocked: boolean
  total: number
  unpublished: number
}

@Injectable()
export class HomeroomLockUseCase {
  constructor(
    private readonly access: HomeroomAccessService,
    private readonly academic: IAcademicLookupPort,
    private readonly publishClass: PublishClassReportCardsUseCase,
    private readonly unpublishClass: UnpublishClassReportCardsUseCase,
  ) {}

  async lock(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<HomeroomLockResult> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'manage')
    const result = await this.publishClass.execute({
      classroomId,
      semesterId: semester.id,
    })
    if (result.published === 0 && result.alreadyPublished === 0) {
      throw new BadRequestException(
        'Belum ada nilai yang dikirim untuk dikunci di kelas ini',
      )
    }
    return {
      classroomId,
      semesterId: semester.id,
      isLocked: true,
      total: result.total,
      published: result.published,
      alreadyPublished: result.alreadyPublished,
      withoutScores: result.withoutScores,
    }
  }

  async unlock(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<HomeroomUnlockResult> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'manage')
    const result = await this.unpublishClass.execute({
      classroomId,
      semesterId: semester.id,
    })
    return {
      classroomId,
      semesterId: semester.id,
      isLocked: false,
      total: result.total,
      unpublished: result.unpublished,
    }
  }
}
