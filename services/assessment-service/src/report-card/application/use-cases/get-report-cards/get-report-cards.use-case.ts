import { Injectable } from '@nestjs/common'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { BulkGenerateReportCardsUseCase } from '../bulk-generate-report-cards/bulk-generate-report-cards.use-case.js'
import type {
  GetReportCardsInput,
  SelfServiceScope,
} from './get-report-cards.input.js'

@Injectable()
export class GetReportCardsUseCase {
  constructor(
    private readonly reportCardRepository: IReportCardRepository,
    private readonly bulkGenerate: BulkGenerateReportCardsUseCase,
  ) {}

  async execute(query: GetReportCardsInput, scope?: SelfServiceScope) {
    if (!scope && query.classroomId && query.semesterId) {
      await this.bulkGenerate.execute({
        classroomId: query.classroomId,
        semesterId: query.semesterId,
      })
    }
    return this.reportCardRepository.findAll({
      page: query.page,
      limit: query.limit,
      studentId: query.studentId,
      classroomId: query.classroomId,
      classroomIds: query.classroomIds,
      semesterId: query.semesterId,
      isPublished: query.isPublished,
      ...(scope && { studentId: scope.studentId, isPublished: true }),
    })
  }
}
