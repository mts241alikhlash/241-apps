import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import {
  PaginatedResult,
  PaginationQueryInput,
} from '@mts241alikhlash/nest-core/domain'
import { StudentScoreEntity } from '../entities/student-score.entity.js'
import { StudentScoreWithDetails } from '../entities/student-score.entity.js'

export type { StudentScoreWithDetails }

export interface ReportCardScoreRow {
  id: string
  enrollmentId: string
  assessmentItemId: string
  score: number | null
  originalScore?: number | null
  adjusted?: boolean
  note?: string | null
  assessmentItem: {
    id: string
    name: string
    type: AssessmentType
    weight?: number | null
    maxScore?: number | null
    isFinalOverride?: boolean
    material?: string | null
    teachingAssignment: {
      id: string
      passingScore?: number | null
      subject: {
        id: string
        name: string
        code?: string | null
      }
      classroom: {
        gradeId: string
        academicYearId: string
      }
      assessmentWeights: { type: AssessmentType; weight: number }[]
      assessedItems?: {
        id: string
        name: string
        type: AssessmentType
        maxScore: number
      }[]
    }
  }
}

export interface StudentScoreRosterItem {
  enrollmentId: string
  studentName: string
  nis: string
  nisn?: string
  gender?: string | null
  scoreId: string | null
  score: number | null
  adjustedScore: number | null
  note: string | null
}

export interface StudentScoreQueryInput extends PaginationQueryInput {
  assessmentItemId?: string
  enrollmentId?: string
  classroomId?: string
  semesterId?: string
  studentId?: string
}

export interface CreateStudentScoreRepositoryInput {
  enrollmentId: string
  assessmentItemId: string
  score?: number | null
  note?: string | null
}

export interface UpdateStudentScoreRepositoryInput {
  score?: number | null
  note?: string | null
}

export interface BulkStudentScoreRecord {
  enrollmentId: string
  score?: number | null
  adjustedScore?: number | null
  note?: string | null
}

export interface BulkUpsertResult {
  saved: number
}

export interface ItemEnrollmentScore {
  assessmentItemId: string
  enrollmentId: string
  score: number | null
}

export interface ScoreAdjustment {
  enrollmentId: string
  originalScore: number | null
  adjustedScore: number | null
}

export interface ScoreAdjustmentRecord {
  enrollmentId: string
  adjustedScore: number | null
}

export abstract class IStudentScoreRepository {
  abstract findAll(
    query: StudentScoreQueryInput,
  ): Promise<PaginatedResult<StudentScoreWithDetails>>
  abstract findById(id: string): Promise<StudentScoreWithDetails | null>
  abstract findScore(
    assessmentItemId: string,
    studentEnrollmentId: string,
    excludeId?: string,
  ): Promise<StudentScoreEntity | null>
  abstract create(
    input: CreateStudentScoreRepositoryInput,
  ): Promise<StudentScoreWithDetails>
  abstract update(
    id: string,
    input: UpdateStudentScoreRepositoryInput,
  ): Promise<StudentScoreWithDetails>
  abstract remove(id: string): Promise<StudentScoreEntity>
  abstract softDelete(id: string): Promise<StudentScoreEntity>
  abstract restore(
    id: string,
    input?: UpdateStudentScoreRepositoryInput,
  ): Promise<StudentScoreEntity>
  abstract findDuplicate(
    enrollmentId: string,
    assessmentItemId: string,
    excludeId?: string,
  ): Promise<StudentScoreEntity | null>
  abstract findSoftDeleted(
    enrollmentId: string,
    assessmentItemId: string,
  ): Promise<StudentScoreEntity | null>
  abstract bulkUpsert(
    assessmentItemId: string,
    records: BulkStudentScoreRecord[],
    correctedById?: string | null,
    adjustedById?: string | null,
  ): Promise<BulkUpsertResult>
  abstract getRoster(
    assessmentItemId: string,
    classroomId?: string,
    semesterId?: string,
  ): Promise<StudentScoreRosterItem[]>
  abstract findScoresForItems(
    assessmentItemIds: string[],
    enrollmentIds: string[],
  ): Promise<ItemEnrollmentScore[]>
  abstract listAdjustments(
    assessmentItemId: string,
    enrollmentIds: string[],
  ): Promise<ScoreAdjustment[]>
  abstract saveAdjustments(
    assessmentItemId: string,
    records: ScoreAdjustmentRecord[],
    adjustedById: string,
  ): Promise<void>
  abstract findLiveForReportCard(
    enrollmentId: string,
  ): Promise<ReportCardScoreRow[]>
  abstract findAllForReportCard(
    enrollmentId: string,
  ): Promise<ReportCardScoreRow[]>
}
