export interface StudentBiodataParty {
  name: string
  occupation: string | null
}

export interface StudentBiodataSummary {
  id: string
  userId: string
  childOrder: number | null
  familyStatus: string | null
  previousSchoolName: string | null
  admittedAt: string | null
  admittedGradeName: string | null
  father: StudentBiodataParty | null
  mother: StudentBiodataParty | null
  guardian: StudentBiodataParty | null
}

export abstract class IStudentBiodataPort {
  abstract findAddressesByUserIds(
    userIds: string[],
  ): Promise<Map<string, string>>
  abstract findByStudentIds(ids: string[]): Promise<StudentBiodataSummary[]>
}
