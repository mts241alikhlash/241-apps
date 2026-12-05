export interface SchoolProfile {
  name: string
  email: string | null
  phone: string | null
  nsm: string | null
  npsn: string | null
  address: string | null
}

export abstract class ISchoolProfilePort {
  abstract getProfile(): Promise<SchoolProfile | null>
}
