import { Injectable, NotFoundException } from '@nestjs/common'
import { IStudentScoreRepository } from '../../../domain/repositories/student-score.repository.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'

@Injectable()
export class DeleteStudentScoreUseCase {
  constructor(
    private readonly studentScoreRepository: IStudentScoreRepository,
    private readonly classroomLock: ClassroomLockService,
  ) {}
  async execute(id: string) {
    const r = await this.studentScoreRepository.findById(id)
    if (!r) throw new NotFoundException(`StudentScore ${id} not found`)
    await this.classroomLock.ensureEnrollmentsUnlocked([r.enrollmentId])
    return this.studentScoreRepository.softDelete(id)
  }
}
