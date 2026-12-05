export const ADMISSION_STATUS_FILTERS = [
  'DRAFT',
  'SUBMITTED',
  'REVISION_NEEDED',
  'VERIFIED',
  'ACCEPTED',
  'ENROLLING',
  'REJECTED',
  'ENROLLED',
] as const
export type AdmissionStatusFilter = (typeof ADMISSION_STATUS_FILTERS)[number]

export interface AdmissionSearchQuery {
  search?: string
  status?: AdmissionStatusFilter
  waveId?: string
  limit?: number
}

export interface AdmissionApplicationRef {
  id: string
  userId: string
  registrationNumber: string
  fullName: string
  status: string
  waveId: string
  waveName: string | null
  targetGradeId: string | null
}

export abstract class IAdmissionLookupPort {
  abstract listApplications(
    query?: AdmissionSearchQuery,
  ): Promise<AdmissionApplicationRef[]>
  abstract findByUserIds(
    userIds: readonly string[],
  ): Promise<AdmissionApplicationRef[]>
}
