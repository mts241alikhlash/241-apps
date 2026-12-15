import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import {
  ASSESSMENT_ITEM_NAME_CONFLICT_MESSAGE,
  ASSESSMENT_ITEM_NAME_REQUIRED_MESSAGE,
} from '../../../constants/assessment.constants.js'
import {
  AssessmentItemWithDetails,
  IAssessmentItemRepository,
} from '../../../domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { TeachingActor } from '../../teaching-actor.js'
import type { CreateAssessmentItemInput } from './create-assessment-item.input.js'

@Injectable()
export class CreateAssessmentItemUseCase {
  constructor(
    private readonly assessmentItemRepository: IAssessmentItemRepository,
    private readonly academicLookup: IAcademicLookupPort,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    input: CreateAssessmentItemInput,
    actor: TeachingActor,
  ): Promise<AssessmentItemWithDetails> {
    const employeeId = await this.employeeIdentity.findEmployeeIdByUserId(
      actor.userId,
    )
    const teaches =
      actor.manageAll ||
      (employeeId !== null &&
        (await this.gradingScope.teachesTeachingAssignment(
          employeeId,
          input.teachingAssignmentId,
        )))
    if (!teaches) {
      throw new ForbiddenException(
        'You can only add items to the classes you teach',
      )
    }

    const exists = await this.academicLookup.teachingAssignmentExists(
      input.teachingAssignmentId,
    )
    if (!exists) {
      throw new BadRequestException('Teaching assignment not found')
    }

    await this.classroomLock.ensureAssignmentUnlocked(
      input.teachingAssignmentId,
    )

    const name = input.name.trim()
    if (name.length === 0) {
      throw new BadRequestException(ASSESSMENT_ITEM_NAME_REQUIRED_MESSAGE)
    }
    const clash = await this.assessmentItemRepository.findNameClash(
      input.teachingAssignmentId,
      name,
    )
    if (clash) {
      throw new BadRequestException(ASSESSMENT_ITEM_NAME_CONFLICT_MESSAGE)
    }

    return this.assessmentItemRepository.create({
      teachingAssignmentId: input.teachingAssignmentId,
      name,
      type: input.type,
      weight: input.weight,
      maxScore: input.maxScore,
      material: input.material,
      kktp: input.kktp,
      assessmentDate: input.assessmentDate,
    })
  }
}
