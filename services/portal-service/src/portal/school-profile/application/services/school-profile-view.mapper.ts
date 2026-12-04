import type {
  SchoolAcademicSnapshot,
  SchoolHrSnapshot,
  SchoolIdentitySnapshot,
  SchoolSnapshot,
  SchoolStudentSnapshot,
} from '../../../../platform/school-snapshot/school-snapshot.port.js'
import type { SchoolProfileEntity } from '../../domain/entities/school-profile.entity.js'
import {
  mergeEditorialWithDefaults,
  type SchoolProfileEditorial,
} from '../../domain/policies/school-profile-editorial.schema.js'

export interface PublicSchoolProfileResult {
  editorial: SchoolProfileEditorial
  identity: SchoolIdentitySnapshot | null
  academic: SchoolAcademicSnapshot | null
  hr: SchoolHrSnapshot | null
  student: SchoolStudentSnapshot | null
  syncedAt: string
}

export interface AdminSchoolProfileResult {
  draft: SchoolProfileEditorial | null
  published: SchoolProfileEditorial | null
  defaults: SchoolProfileEditorial
  liveSnapshot: SchoolSnapshot
  hasUnpublishedChanges: boolean
  publishedAt: Date | null
  draftUpdatedAt: Date | null
}

export function toAdminSchoolProfileResult(
  entity: SchoolProfileEntity | null,
  liveSnapshot: SchoolSnapshot,
): AdminSchoolProfileResult {
  return {
    draft: entity?.draft ? mergeEditorialWithDefaults(entity.draft) : null,
    published: entity?.published
      ? mergeEditorialWithDefaults(entity.published)
      : null,
    defaults: mergeEditorialWithDefaults(null),
    liveSnapshot,
    hasUnpublishedChanges: entity?.draft != null,
    publishedAt: entity?.publishedAt ?? null,
    draftUpdatedAt: entity?.draftUpdatedAt ?? null,
  }
}
