import { Injectable } from '@nestjs/common'
import type {
  ExamScore,
  ExamScoreInput,
} from '../../../domain/entities/exam-score.entity.js'
import { IExamScoreRepository } from '../../../domain/repositories/exam-score.repository.js'
import { SyncExamScoreUseCase } from '../../../../assessment/application/use-cases/sync-exam-score/sync-exam-score.use-case.js'

@Injectable()
export class UpsertExamScoreUseCase {
  constructor(
    private readonly scores: IExamScoreRepository,
    private readonly sync: SyncExamScoreUseCase,
  ) {}

  async execute(input: ExamScoreInput): Promise<ExamScore> {
    const stored = await this.scores.upsert(input)
    await this.sync.execute(stored)
    return stored
  }
}
