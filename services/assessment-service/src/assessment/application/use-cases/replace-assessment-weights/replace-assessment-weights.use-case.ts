import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ASSESSMENT_WEIGHT_TOTAL } from '../../../constants/assessment.constants.js'
import {
  AssessmentWeightEntity,
  IAssessmentWeightRepository,
} from '../../../domain/repositories/assessment-weight.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { TeachingActor } from '../../teaching-actor.js'
import type { ReplaceAssessmentWeightsInput } from './replace-assessment-weights.input.js'

@Injectable()
export class ReplaceAssessmentWeightsUseCase {
  constructor(
    private readonly assessmentWeightRepository: IAssessmentWeightRepository,
    private readonly academicLookup: IAcademicLookupPort,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    input: ReplaceAssessmentWeightsInput,
    actor: TeachingActor,
  ): Promise<AssessmentWeightEntity[]> {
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
        'You can only change the weights of the classes you teach',
      )
    }

    const assignment = await this.academicLookup.teachingAssignmentExists(
      input.teachingAssignmentId,
    )
    if (!assignment) {
      throw new NotFoundException(
        `Teaching assignment with ID ${input.teachingAssignmentId} not found`,
      )
    }

    await this.classroomLock.ensureAssignmentUnlocked(
      input.teachingAssignmentId,
    )

    const seen = new Set<string>()
    for (const record of input.weights) {
      if (seen.has(record.type)) {
        throw new BadRequestException(
          `Assessment type ${record.type} is listed more than once`,
        )
      }
      seen.add(record.type)
    }

    const total = input.weights.reduce((sum, record) => sum + record.weight, 0)
    if (Math.round(total * 100) / 100 !== ASSESSMENT_WEIGHT_TOTAL) {
      throw new BadRequestException(
        `Assessment weights must total ${ASSESSMENT_WEIGHT_TOTAL}, received ${total}`,
      )
    }

    return this.assessmentWeightRepository.replaceForTeachingAssignment({
      teachingAssignmentId: input.teachingAssignmentId,
      weights: input.weights,
    })
  }
}
