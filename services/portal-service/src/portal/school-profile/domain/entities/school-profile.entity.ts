import type { SchoolProfileEditorial } from '../policies/school-profile-editorial.schema.js'

export interface SchoolProfileEntity {
  id: string
  key: string
  published: SchoolProfileEditorial | null
  draft: SchoolProfileEditorial | null
  publishedAt: Date | null
  publishedById: string | null
  draftUpdatedAt: Date | null
  draftUpdatedById: string | null
  createdAt: Date
  updatedAt: Date
}
