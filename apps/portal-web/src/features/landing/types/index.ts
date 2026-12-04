import type { components } from '@mts241alikhlash/portal-api'
import type { PublicAgendaEntry } from '@/features/agenda'
import type { PublicAlbumSummary } from '@/features/gallery'
import type { PostSummary } from '@/features/post'

export type PublicSchoolProfile =
  components['schemas']['PublicSchoolProfileResponseDto']
export type SchoolProfileEditorial =
  components['schemas']['SchoolProfileEditorialDto']
export type SchoolProfileHero = components['schemas']['SchoolProfileHeroDto']
export type SchoolProfileHeroSlide =
  components['schemas']['SchoolProfileHeroSlideDto']
export type SchoolProfileAbout = components['schemas']['SchoolProfileAboutDto']
export type SchoolProfileAccreditation =
  components['schemas']['SchoolProfileAccreditationDto']
export type SchoolProfileHighlight =
  components['schemas']['SchoolProfileHighlightDto']
export type SchoolIdentitySnapshot =
  components['schemas']['SchoolIdentitySnapshotDto']
export type SchoolIdentityAddressParts =
  components['schemas']['SchoolIdentityAddressPartsDto']
export type SchoolIdentitySocialMedia =
  components['schemas']['SchoolIdentitySocialMediaDto']
export type SchoolAcademicSnapshot =
  components['schemas']['SchoolAcademicSnapshotDto']
export type SchoolAcademicGrade =
  components['schemas']['SchoolAcademicGradeDto']
export type SchoolAcademicSubjectGroup =
  components['schemas']['SchoolAcademicSubjectGroupDto']
export type SchoolAcademicSubject =
  components['schemas']['SchoolAcademicSubjectDto']
export type SchoolAcademicExtracurricular =
  components['schemas']['SchoolAcademicExtracurricularDto']
export type SchoolHrSnapshot = components['schemas']['SchoolHrSnapshotDto']
export type SchoolLeadershipMember =
  components['schemas']['SchoolLeadershipMemberDto']
export type SchoolStudentSnapshot =
  components['schemas']['SchoolStudentSnapshotDto']

export type PublicSearchResult =
  components['schemas']['PublicSearchResponseDto']
export type PublicSearchPageItem =
  components['schemas']['PublicSearchPageItemDto']
export type PublicSearchPostItem = components['schemas']['PostSummaryDto']
export type PublicSearchAgendaItem = components['schemas']['AgendaSummaryDto']
export type PublicSearchAlbumItem = components['schemas']['AlbumSummaryDto']

export type PublicNavItem = components['schemas']['PublicNavItemResponseDto']

export type LandingHomepageItem =
  PostSummary | PublicAgendaEntry | PublicAlbumSummary

export interface LandingHomepageSection {
  key: string
  displayOrder: number
  kind: 'post' | 'agenda' | 'album'
  items: LandingHomepageItem[]
}

export interface LandingHomepageResponse {
  sections: LandingHomepageSection[]
}
