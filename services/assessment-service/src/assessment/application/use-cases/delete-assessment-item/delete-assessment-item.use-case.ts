import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { AssessmentItemEntity } from '../../../domain/entities/assessment-item.entity.js'
import { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { TeachingActor } from '../../teaching-actor.js'

@Injectable()
export class DeleteAssessmentItemUseCase {
  constructor(
    private readonly assessmentItemRepository: IAssessmentItemRepository,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    id: string,
    actor: TeachingActor,
  ): Promise<AssessmentItemEntity> {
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
        'You can only delete items of the classes you teach',
      )
    }

    await this.classroomLock.ensureAssignmentUnlocked(item.teachingAssignmentId)

    return this.assessmentItemRepository.remove(id)
  }
}
