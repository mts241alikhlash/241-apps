export interface SchoolUnitProfile {
  name: string
  email: string | null
  phone: string | null
  nsm?: string | null
  npsn?: string | null
  address?: string | null
}

export abstract class ISchoolUnitIdentityReadPort {
  abstract findSchoolUnitProfile(): Promise<SchoolUnitProfile | null>
}
