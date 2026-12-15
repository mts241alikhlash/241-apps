import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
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
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { TeachingActor } from '../../teaching-actor.js'
import type { UpdateAssessmentItemInput } from './update-assessment-item.input.js'

@Injectable()
export class UpdateAssessmentItemUseCase {
  constructor(
    private readonly assessmentItemRepository: IAssessmentItemRepository,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    id: string,
    input: UpdateAssessmentItemInput,
    actor: TeachingActor,
  ): Promise<AssessmentItemWithDetails> {
    const item = await this.assessmentItemRepository.findById(id)
    if (!item) {
      throw new NotFoundException('Assessment item not found')
    }

    const employeeId = await this.employeeIdentity.findEmployeeIdByUserId(
      actor.userId,
    )
    const teaches =
      actor.manageAll ||
      (employeeId !== null &&
        (await this.gradingScope.teachesAssessmentItem(employeeId, id)))
    if (!teaches) {
      throw new ForbiddenException(
        'You can only change items of the classes you teach',
      )
    }

    await this.classroomLock.ensureAssignmentUnlocked(item.teachingAssignmentId)

    let name: string | undefined
    if (input.name !== undefined) {
      name = input.name.trim()
      if (name.length === 0) {
        throw new BadRequestException(ASSESSMENT_ITEM_NAME_REQUIRED_MESSAGE)
      }
      const clash = await this.assessmentItemRepository.findNameClash(
        item.teachingAssignmentId,
        name,
        id,
      )
      if (clash) {
        throw new BadRequestException(ASSESSMENT_ITEM_NAME_CONFLICT_MESSAGE)
      }
    }

    return this.assessmentItemRepository.update(id, {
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
