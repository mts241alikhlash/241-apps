import type { SchoolProfileEntity } from '../entities/school-profile.entity.js'
import type { SchoolProfileEditorial } from '../policies/school-profile-editorial.schema.js'

export abstract class ISchoolProfileRepository {
  abstract findDefault(): Promise<SchoolProfileEntity | null>
  abstract saveDraft(
    draft: SchoolProfileEditorial,
    userId: string,
  ): Promise<SchoolProfileEntity>
  abstract publish(
    userId: string,
    expectedDraftUpdatedAt?: Date | null,
  ): Promise<SchoolProfileEntity | null>
  abstract restoreState(
    previous: SchoolProfileEntity,
    expectedPublishedAt: Date | null,
  ): Promise<void>
  abstract discardDraft(): Promise<SchoolProfileEntity | null>
  abstract listDraftFileIds(): Promise<string[]>
}
