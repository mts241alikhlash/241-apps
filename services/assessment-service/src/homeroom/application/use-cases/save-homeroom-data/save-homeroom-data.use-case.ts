import { BadRequestException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import {
  HOMEROOM_ENROLLMENT_LIMIT,
  HOMEROOM_ENROLLMENT_NOT_IN_CLASS_MESSAGE,
  HOMEROOM_EVEN_SEMESTER_ONLY_MESSAGE,
} from '../../../constants/homeroom.constants.js'
import { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../services/homeroom-access.service.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'
import type { SaveHomeroomDataInput } from './save-homeroom-data.input.js'

export interface SaveHomeroomDataResult {
  saved: number
}

@Injectable()
export class SaveHomeroomDataUseCase {
  constructor(
    private readonly access: HomeroomAccessService,
    private readonly academic: IAcademicLookupPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly records: IHomeroomRecordRepository,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    input: SaveHomeroomDataInput,
  ): Promise<SaveHomeroomDataResult> {
    const semester = await resolveHomeroomSemester(
      this.academic,
      input.semesterId,
    )
    await this.access.ensure(caller, classroomId, semester.id, 'manage')
    await this.classroomLock.ensureClassroomUnlocked(classroomId, semester.id)

    const ids = input.students.map((student) => student.enrollmentId)
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Each student may appear only once')
    }

    const setsPromotion = input.students.some(
      (student) =>
        student.promotionStatus !== null || student.promotionTarget !== null,
    )
    if (setsPromotion && !semester.isEven) {
      throw new BadRequestException(HOMEROOM_EVEN_SEMESTER_ONLY_MESSAGE)
    }

    const enrolled = new Set(
      (
        await this.enrollmentLookup.listByClassroom(
          classroomId,
          semester.id,
          HOMEROOM_ENROLLMENT_LIMIT,
        )
      ).map((enrollment) => enrollment.id),
    )
    if (ids.some((id) => !enrolled.has(id))) {
      throw new BadRequestException(HOMEROOM_ENROLLMENT_NOT_IN_CLASS_MESSAGE)
    }

    await this.records.upsertMany(input.students)
    return { saved: input.students.length }
  }
}
