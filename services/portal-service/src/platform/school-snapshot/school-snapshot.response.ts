import { z } from 'zod'
import type {
  SchoolAcademicSnapshot,
  SchoolIdentitySnapshot,
  SchoolStudentSnapshot,
} from './school-snapshot.port.js'

const addressPartsSchema = z.object({
  street: z.string(),
  rt: z.string(),
  rw: z.string(),
  village: z.string(),
  district: z.string(),
  city: z.string(),
  province: z.string(),
  postalCode: z.string(),
})

const socialMediaSchema = z.object({
  name: z.string(),
  baseUrl: z.string(),
  username: z.string(),
})

const identityEnvelopeSchema = z.object({
  data: z
    .object({
      name: z.string(),
      surname: z.string().nullable(),
      status: z.enum(['PRIVATE', 'PUBLIC']).nullable(),
      typeName: z.string().nullable(),
      email: z.string().nullable(),
      phone: z.string().nullable(),
      website: z.string().nullable(),
      nsm: z.string().nullable(),
      npsn: z.string().nullable(),
      address: z.string().nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
      addressParts: addressPartsSchema.nullable(),
      socialMedias: z.array(socialMediaSchema),
    })
    .nullable(),
})

const academicEnvelopeSchema = z.object({
  data: z.object({
    academicYear: z.object({ name: z.string() }).nullable(),
    curricula: z.array(z.string()),
    primaryCurriculumName: z.string().nullable(),
    classroomCount: z.number(),
    classrooms: z.array(z.string()),
    subjectCount: z.number(),
    grades: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        level: z.number(),
        curriculumName: z.string().nullable(),
        subjectGroups: z.array(
          z.object({
            label: z.string(),
            subjects: z.array(
              z.object({
                code: z.string().nullable(),
                name: z.string(),
              }),
            ),
          }),
        ),
      }),
    ),
    extracurriculars: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string().nullable(),
      }),
    ),
  }),
})

const hrEnvelopeSchema = z.object({
  data: z.object({
    totalEmployees: z.number(),
    teacherCount: z.number(),
    staffCount: z.number(),
    leadership: z.array(
      z.object({
        userId: z.string(),
        positionName: z.string(),
      }),
    ),
  }),
})

const studentEnvelopeSchema = z.object({
  data: z.object({
    activeStudentCount: z.number(),
    graduatedStudentCount: z.number(),
  }),
})

export interface RawHrPublicSummary {
  totalEmployees: number
  teacherCount: number
  staffCount: number
  leadership: { userId: string; positionName: string }[]
}

export function parseIdentitySnapshot(
  body: unknown,
): SchoolIdentitySnapshot | null | undefined {
  const parsed = identityEnvelopeSchema.safeParse(body)
  return parsed.success ? parsed.data.data : undefined
}

export function parseAcademicSnapshot(
  body: unknown,
): SchoolAcademicSnapshot | undefined {
  const parsed = academicEnvelopeSchema.safeParse(body)
  return parsed.success ? parsed.data.data : undefined
}

export function parseHrSnapshot(body: unknown): RawHrPublicSummary | undefined {
  const parsed = hrEnvelopeSchema.safeParse(body)
  return parsed.success ? parsed.data.data : undefined
}

export function parseStudentSnapshot(
  body: unknown,
): SchoolStudentSnapshot | undefined {
  const parsed = studentEnvelopeSchema.safeParse(body)
  return parsed.success ? parsed.data.data : undefined
}
