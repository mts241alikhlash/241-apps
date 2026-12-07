import { ServiceUnavailableException } from '@nestjs/common'
import { GetLookupContextUseCase } from './get-context.use-case.js'

const PROFILE = {
  name: 'MTs Persis 241 Al-Ikhlash',
  email: 'info@mts241.sch.id',
  phone: '0262-123456',
  nsm: '121232050001',
  npsn: '20277777',
  address: 'Garut',
}

describe('GetLookupContextUseCase', () => {
  it('returns active academic year name and school profile with degraded=false when both succeed', async () => {
    const academic = {
      getActiveAcademicYear: vi
        .fn()
        .mockResolvedValue({ id: 'ay-1', name: '2026/2027' }),
      listClassroomsByAcademicYear: vi.fn(),
    }
    const school = {
      getProfile: vi.fn().mockResolvedValue(PROFILE),
    }

    const useCase = new GetLookupContextUseCase(academic, school)

    await expect(useCase.execute()).resolves.toEqual({
      activeAcademicYearName: '2026/2027',
      schoolProfile: PROFILE,
      degraded: false,
    })
  })

  it('returns null academic year name without degraded=true when academic-service reports none active', async () => {
    const academic = {
      getActiveAcademicYear: vi.fn().mockResolvedValue(null),
      listClassroomsByAcademicYear: vi.fn(),
    }
    const school = {
      getProfile: vi.fn().mockResolvedValue(PROFILE),
    }

    const useCase = new GetLookupContextUseCase(academic, school)

    await expect(useCase.execute()).resolves.toEqual({
      activeAcademicYearName: null,
      schoolProfile: PROFILE,
      degraded: false,
    })
  })

  it('marks degraded=true and falls back to null when either or both upstream services reject', async () => {
    const academicDown = new GetLookupContextUseCase(
      {
        getActiveAcademicYear: vi
          .fn()
          .mockRejectedValue(new ServiceUnavailableException('academic down')),
        listClassroomsByAcademicYear: vi.fn(),
      },
      {
        getProfile: vi.fn().mockResolvedValue(PROFILE),
      },
    )
    await expect(academicDown.execute()).resolves.toEqual({
      activeAcademicYearName: null,
      schoolProfile: PROFILE,
      degraded: true,
    })

    const profileDown = new GetLookupContextUseCase(
      {
        getActiveAcademicYear: vi
          .fn()
          .mockResolvedValue({ id: 'ay-1', name: '2026/2027' }),
        listClassroomsByAcademicYear: vi.fn(),
      },
      {
        getProfile: vi.fn().mockRejectedValue(new Error('timeout')),
      },
    )
    await expect(profileDown.execute()).resolves.toEqual({
      activeAcademicYearName: '2026/2027',
      schoolProfile: null,
      degraded: true,
    })

    const bothDown = new GetLookupContextUseCase(
      {
        getActiveAcademicYear: vi.fn().mockRejectedValue(new Error('err1')),
        listClassroomsByAcademicYear: vi.fn(),
      },
      {
        getProfile: vi.fn().mockRejectedValue(new Error('err2')),
      },
    )
    await expect(bothDown.execute()).resolves.toEqual({
      activeAcademicYearName: null,
      schoolProfile: null,
      degraded: true,
    })
  })
})
