export const FAMILY_STATUSES = ['BIOLOGICAL', 'STEP', 'ADOPTED'] as const

export type FamilyStatus = (typeof FAMILY_STATUSES)[number]

export interface AdmissionBiodata {
  childOrder?: number | null
  siblingCount?: number | null
  familyStatus?: FamilyStatus | null
  previousSchoolName?: string | null
  previousSchoolNpsn?: string | null
  previousSchoolAddress?: string | null
}
