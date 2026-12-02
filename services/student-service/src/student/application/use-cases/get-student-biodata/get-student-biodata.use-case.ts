import { Injectable } from '@nestjs/common'
import {
  IAcademicLookupPort,
  type GradeSummary,
  type OccupationSummary,
} from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IStudentIdentityReadPort } from '../../../domain/repositories/student-identity-read.port.js'

const FAMILY_STATUS: Record<string, string> = {
  BIOLOGICAL: 'Anak Kandung',
  STEP: 'Anak Tiri',
  ADOPTED: 'Anak Angkat',
}

export interface StudentBiodataParty {
  name: string
  occupation: string | null
}

export interface StudentBiodata {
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

@Injectable()
export class GetStudentBiodataUseCase {
  constructor(
    private readonly studentIdentityRead: IStudentIdentityReadPort,
    private readonly academic: IAcademicLookupPort,
  ) {}

  async execute(ids: string[]): Promise<StudentBiodata[]> {
    const rows = await this.studentIdentityRead.listBiodataByIds(ids)
    const gradeIds = [
      ...new Set(
        rows
          .map((r) => r.admittedGradeId)
          .filter((id): id is string => Boolean(id)),
      ),
    ]
    const occupationIds = [
      ...new Set(rows.flatMap((r) => r.parents.map((p) => p.occupationId))),
    ]
    const [grades, occupations] = await Promise.all([
      gradeIds.length
        ? this.academic.listGradesByIds(gradeIds)
        : Promise.resolve<GradeSummary[]>([]),
      occupationIds.length
        ? this.academic.listOccupationsByIds(occupationIds)
        : Promise.resolve<OccupationSummary[]>([]),
    ])
    const gradeName = new Map(grades.map((g) => [g.id, g.name] as const))
    const occupationName = new Map(
      occupations.map((o) => [o.id, o.name] as const),
    )

    return rows.map((row) => {
      const toParty = (
        found: (typeof row.parents)[number] | undefined,
      ): StudentBiodataParty | null =>
        found
          ? {
              name: found.name,
              occupation: occupationName.get(found.occupationId) ?? null,
            }
          : null
      const party = (relation: string): StudentBiodataParty | null =>
        toParty(row.parents.find((p) => p.relation === relation))
      return {
        id: row.id,
        userId: row.userId,
        childOrder: row.childOrder,
        familyStatus: row.familyStatus
          ? (FAMILY_STATUS[row.familyStatus] ?? row.familyStatus)
          : null,
        previousSchoolName: row.previousSchoolName,
        admittedAt: row.admittedAt
          ? row.admittedAt.toISOString().slice(0, 10)
          : null,
        admittedGradeName: row.admittedGradeId
          ? (gradeName.get(row.admittedGradeId) ?? null)
          : null,
        father: party('FATHER'),
        mother: party('MOTHER'),
        guardian: toParty(
          row.parents.find((p) => p.isPrimary) ??
            row.parents.find((p) => p.relation === 'GUARDIAN'),
        ),
      }
    })
  }
}
