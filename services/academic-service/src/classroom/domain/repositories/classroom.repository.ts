import {
  PaginatedResult,
  PaginationQueryInput,
} from '@mts241alikhlash/nest-core/domain'
import {
  ClassroomEntity,
  ClassroomWithDetails,
} from '../entities/classroom.entity.js'

export type { ClassroomEntity, ClassroomWithDetails }

export interface ClassroomQueryInput extends PaginationQueryInput {
  academicYearId?: string
  gradeId?: string
  search?: string
  isActive?: boolean
}

export interface CreateClassroomRepositoryInput {
  academicYearId: string
  gradeId: string
  code: string
  name?: string | null
  capacity: number
  isActive?: boolean
}

export type UpdateClassroomRepositoryInput =
  Partial<CreateClassroomRepositoryInput>

export interface CopyClassroomsResult {
  created: number
  skipped: number
}

export interface ClassroomDetailRow {
  id: string
  code: string
  name: string | null
  gradeId: string
  academicYearId: string
  capacity: number
  grade: { level: number; name: string } | null
}

export interface ClassroomDetailListQueryInput {
  academicYearId?: string
  gradeId?: string
}

export abstract class IClassroomRepository {
  abstract findAll(
    query: ClassroomQueryInput,
  ): Promise<PaginatedResult<ClassroomWithDetails>>
  abstract findById(id: string): Promise<ClassroomWithDetails | null>
  abstract findDetailsByIds(ids: string[]): Promise<ClassroomDetailRow[]>
  abstract listDetails(
    query: ClassroomDetailListQueryInput,
  ): Promise<ClassroomDetailRow[]>
  abstract findByCode(
    code: string,
    excludeId?: string,
  ): Promise<ClassroomEntity | null>
  abstract findByName(
    name: string,
    academicYearId: string,
    excludeId?: string,
  ): Promise<ClassroomEntity | null>
  abstract create(
    input: CreateClassroomRepositoryInput,
  ): Promise<ClassroomWithDetails>
  abstract update(
    id: string,
    input: UpdateClassroomRepositoryInput,
  ): Promise<ClassroomWithDetails>
  abstract remove(id: string): Promise<ClassroomEntity>
  abstract softDelete(id: string): Promise<ClassroomEntity>
  abstract findDuplicate(
    code: string,
    academicYearId?: string,
    excludeId?: string,
  ): Promise<ClassroomEntity | null>
  abstract countEnrollments(id: string): Promise<number>
  abstract countTeachingAssignments(id: string): Promise<number>

  abstract copyToAcademicYear(
    sourceAcademicYearId: string,
    targetAcademicYearId: string,
  ): Promise<CopyClassroomsResult>
}
