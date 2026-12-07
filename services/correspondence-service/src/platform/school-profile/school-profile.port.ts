export interface SchoolProfileReadModel {
  name: string
  email: string | null
  phone: string | null
  nsm: string | null
  npsn: string | null
  address: string | null
}

export abstract class ISchoolProfileLookupPort {
  abstract getProfile(): Promise<SchoolProfileReadModel | null>
}
