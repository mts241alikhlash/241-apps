import {
  PaginatedResult,
  PaginationQueryInput,
} from '@mts241alikhlash/nest-core/domain'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { AssessmentItemEntity } from '../entities/assessment-item.entity.js'
import { AssessmentItemWithDetails } from '../entities/assessment-item.entity.js'

export type { AssessmentItemWithDetails }

export interface AssessmentItemQueryInput extends PaginationQueryInput {
  type?: AssessmentType
  teachingAssignmentId?: string
  teachingAssignmentIds?: string[]
}

export interface CreateAssessmentItemRepositoryInput {
  teachingAssignmentId: string
  name: string
  type: AssessmentType
  weight?: number
  maxScore?: number
  material?: string | null
  kktp?: number | null
  assessmentDate?: string | null
  isFinalOverride?: boolean
  examEventId?: string | null
}

export type UpdateAssessmentItemRepositoryInput =
  Partial<CreateAssessmentItemRepositoryInput>

export abstract class IAssessmentItemRepository {
  abstract findAll(
    query: AssessmentItemQueryInput,
  ): Promise<PaginatedResult<AssessmentItemWithDetails>>
  abstract findAllByTeachingAssignment(
    teachingAssignmentId: string,
  ): Promise<AssessmentItemWithDetails[]>
  abstract findById(id: string): Promise<AssessmentItemWithDetails | null>
  abstract findNameClash(
    teachingAssignmentId: string,
    name: string,
    exceptId?: string,
  ): Promise<boolean>
  abstract create(
    input: CreateAssessmentItemRepositoryInput,
  ): Promise<AssessmentItemWithDetails>
  abstract update(
    id: string,
    input: UpdateAssessmentItemRepositoryInput,
  ): Promise<AssessmentItemWithDetails>
  abstract remove(id: string): Promise<AssessmentItemEntity>
  abstract softDelete(id: string): Promise<AssessmentItemEntity>
  abstract countScoresWithAssessmentItem(id: string): Promise<number>
}
