import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { DEFAULT_PASSING_SCORE } from '../../../constants/report-card.constants.js'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { calculateTotalAverage } from '../../services/calculate-subject-grades.js'
import { createEnrollmentGrader } from '../../services/create-enrollment-grader.js'
import type { GenerateReportCardInput } from './generate-report-card.input.js'

@Injectable()
export class GenerateReportCardUseCase {
  private readonly logger = new Logger(GenerateReportCardUseCase.name)

  constructor(
    private readonly reportCardRepository: IReportCardRepository,
    private readonly studentScoreRepository: IStudentScoreRepository,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly academicLookup: IAcademicLookupPort,
  ) {}

  async execute(input: GenerateReportCardInput) {
    const enrollmentId = input.enrollmentId ?? input.studentEnrollmentId ?? ''
    const enrollment = await this.enrollmentLookup.findSummary(enrollmentId)
    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment with ID ${enrollmentId} not found`,
      )
    }

    const existing =
      await this.reportCardRepository.findByEnrollmentId(enrollmentId)
    if (existing?.isPublished) {
      throw new ConflictException(
        'Report card is already published and cannot be regenerated. Unpublish it first.',
      )
    }

    const scores =
      await this.studentScoreRepository.findAllForReportCard(enrollmentId)

    const setting = await this.academicLookup.findSetting()
    const rows = await createEnrollmentGrader(
      this.academicLookup,
      setting?.defaultPassingScore ?? DEFAULT_PASSING_SCORE,
    )(scores)
    const totalAverage = calculateTotalAverage(rows)

    let calculatedRank: number | null = null

    let reportCard = await this.reportCardRepository.upsert({
      enrollmentId,
      totalAverage,
      rank: calculatedRank,
      ...(input.employeeNote !== undefined && {
        employeeNote: input.employeeNote,
      }),
      isPublished: false,
      subjects: rows.map((row) => ({
        subjectId: row.subjectId,
        subjectCode: row.code || null,
        subjectName: row.name,
        score: row.scoreValue,
        passingScore: row.passingScore,
        predicate: row.predicate,
        description: row.description,
        isComplete: row.isComplete,
      })),
    })

    if (!input.skipRanking && totalAverage !== null) {
      const classroomId = enrollment.classroomId
      const semesterId = enrollment.semesterId

      if (classroomId && semesterId) {
        calculatedRank =
          await this.reportCardRepository.calculateAndApplyClassroomRanks(
            classroomId,
            semesterId,
            enrollmentId,
          )

        if (calculatedRank !== null) {
          reportCard = (await this.reportCardRepository.findByEnrollmentId(
            enrollmentId,
          )) ?? { ...reportCard, rank: calculatedRank }
        }
      }
    }

    this.logger.log(
      `ReportCard generated for enrollment ${enrollmentId} — Subjects: ${rows.length}, Avg: ${totalAverage?.toFixed(2) ?? '-'}, Rank: ${calculatedRank ?? '-'}`,
    )

    return reportCard
  }
}
