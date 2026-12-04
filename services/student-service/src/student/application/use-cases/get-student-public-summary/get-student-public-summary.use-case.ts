import { Injectable } from '@nestjs/common'
import {
  IStudentIdentityReadPort,
  type StudentPublicSummary,
} from '../../../domain/repositories/student-identity-read.port.js'

@Injectable()
export class GetStudentPublicSummaryUseCase {
  constructor(private readonly studentIdentityRead: IStudentIdentityReadPort) {}

  async execute(): Promise<StudentPublicSummary> {
    return this.studentIdentityRead.countPublicSummary()
  }
}
