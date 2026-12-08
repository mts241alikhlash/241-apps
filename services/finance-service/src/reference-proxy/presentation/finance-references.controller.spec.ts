import {
  ExecutionContext,
  ForbiddenException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import {
  PERMISSIONS_ANY_KEY,
  PERMISSIONS_KEY,
  PermissionGuard,
} from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import { IAdmissionLookupPort } from '../../platform/admission-lookup/admission-lookup.port.js'
import { IStudentLookupPort } from '../../platform/student-lookup/student-lookup.port.js'
import { FinanceReferencesController } from './finance-references.controller.js'

const AY_1 = '11111111-1111-4111-8111-111111111101'
const GRADE_1 = '22222222-2222-4222-8222-222222222201'
const CLASSROOM_1 = '33333333-3333-4333-8333-333333333301'
const STUDENT_1 = '44444444-4444-4444-8444-444444444401'
const USER_1 = '55555555-5555-4555-8555-555555555501'
const APP_1 = '66666666-6666-4666-8666-666666666601'
const WAVE_1 = '77777777-7777-4777-8777-777777777701'

describe('FinanceReferencesController', () => {
  it('delegates all reference proxy endpoints under finance-reports.read', async () => {
    const academicLookup = {
      activeAcademicYear: vi
        .fn()
        .mockResolvedValue({ id: AY_1, name: '2026/2027' }),
      listAcademicYears: vi.fn().mockResolvedValue([
        { id: AY_1, name: '2026/2027' },
        { id: '11111111-1111-4111-8111-111111111102', name: '2027/2028' },
      ]),
      listSemesters: vi.fn().mockResolvedValue([
        {
          id: 'sem-1',
          academicYearId: AY_1,
          academicYearName: '2026/2027',
          typeId: 't-1',
          typeName: 'Ganjil',
          isActive: true,
          startDate: '2026-07-13',
          endDate: '2026-12-19',
          sequence: 1,
        },
      ]),
      listGrades: vi
        .fn()
        .mockResolvedValue([{ id: GRADE_1, level: 7, name: 'Kelas VII' }]),
      listClassrooms: vi.fn().mockResolvedValue([
        {
          id: CLASSROOM_1,
          code: '7A',
          name: 'VII A',
          gradeId: GRADE_1,
          academicYearId: AY_1,
          capacity: 32,
          gradeLevel: 7,
          gradeName: 'Kelas VII',
        },
      ]),
    } as unknown as IAcademicLookupPort

    const studentLookup = {
      searchStudents: vi.fn().mockResolvedValue([
        {
          id: STUDENT_1,
          userId: USER_1,
          nis: '241001',
          nisn: '0011223344',
          status: 'ACTIVE',
          gradeId: GRADE_1,
          gradeName: 'Kelas VII',
          fullName: 'Ahmad Fauzi',
        },
      ]),
      findStudentIdByUserId: vi.fn(),
      listByIds: vi.fn(),
      searchEnrollments: vi.fn(),
    } as unknown as IStudentLookupPort

    const admissionLookup = {
      listApplications: vi.fn().mockResolvedValue([
        {
          id: APP_1,
          userId: USER_1,
          registrationNumber: 'PPDB-2026-001',
          fullName: 'Budi Santoso',
          status: 'ACCEPTED',
          waveId: WAVE_1,
          waveName: 'Gelombang 1',
          targetGradeId: GRADE_1,
        },
      ]),
      findByUserIds: vi.fn(),
    } as unknown as IAdmissionLookupPort

    const controller = new FinanceReferencesController(
      academicLookup,
      studentLookup,
      admissionLookup,
    )
    const reflector = new Reflector()

    expect(
      reflector.get<string[]>(
        PERMISSIONS_ANY_KEY,
        FinanceReferencesController.prototype.listAcademicYears,
      ),
    ).toEqual(['finance-reports.read', 'finance-budgets.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FinanceReferencesController.prototype.listAcademicYears,
      ),
    ).toBeUndefined()

    const guard = new PermissionGuard(reflector)
    const contextFor = (permissions: string[]) =>
      ({
        getHandler: () =>
          FinanceReferencesController.prototype.listAcademicYears,
        getClass: () => FinanceReferencesController,
        switchToHttp: () => ({
          getRequest: () => ({
            user: { id: 'u-1', roles: ['FINANCE_STAFF'], permissions },
          }),
        }),
      }) as unknown as ExecutionContext
    expect(guard.canActivate(contextFor(['finance-budgets.read']))).toBe(true)
    expect(guard.canActivate(contextFor(['finance-reports.read']))).toBe(true)
    expect(() => guard.canActivate(contextFor(['finance-bills.read']))).toThrow(
      ForbiddenException,
    )

    for (const handler of [
      FinanceReferencesController.prototype.listSemesters,
      FinanceReferencesController.prototype.listGrades,
      FinanceReferencesController.prototype.listClassrooms,
      FinanceReferencesController.prototype.listStudents,
      FinanceReferencesController.prototype.listApplicants,
    ]) {
      expect(reflector.get<string[]>(PERMISSIONS_KEY, handler)).toEqual([
        'finance-reports.read',
      ])
    }

    await expect(controller.listAcademicYears()).resolves.toEqual([
      { id: AY_1, name: '2026/2027', isActive: true },
      {
        id: '11111111-1111-4111-8111-111111111102',
        name: '2027/2028',
        isActive: false,
      },
    ])
    await expect(controller.listSemesters()).resolves.toHaveLength(1)
    await expect(controller.listGrades()).resolves.toEqual([
      { id: GRADE_1, level: 7, name: 'Kelas VII' },
    ])
    await expect(
      controller.listClassrooms({ academicYearId: AY_1, gradeId: GRADE_1 }),
    ).resolves.toEqual([
      {
        id: CLASSROOM_1,
        code: '7A',
        name: 'VII A',
        gradeId: GRADE_1,
        academicYearId: AY_1,
        capacity: 32,
        gradeLevel: 7,
        gradeName: 'Kelas VII',
      },
    ])
    await expect(
      controller.listStudents({ search: 'Ahmad', status: 'ACTIVE', limit: 20 }),
    ).resolves.toEqual([
      {
        id: STUDENT_1,
        userId: USER_1,
        nis: '241001',
        nisn: '0011223344',
        status: 'ACTIVE',
        gradeId: GRADE_1,
        gradeName: 'Kelas VII',
        fullName: 'Ahmad Fauzi',
      },
    ])
    await expect(
      controller.listApplicants({ search: 'Budi', status: 'ACCEPTED' }),
    ).resolves.toEqual([
      {
        id: APP_1,
        userId: USER_1,
        registrationNumber: 'PPDB-2026-001',
        fullName: 'Budi Santoso',
        status: 'ACCEPTED',
        waveId: WAVE_1,
        waveName: 'Gelombang 1',
        targetGradeId: GRADE_1,
      },
    ])
  })

  describe('query DTO validation', () => {
    let app: INestApplication
    let baseUrl: string
    const listClassrooms = vi.fn().mockResolvedValue([])
    const searchStudents = vi.fn().mockResolvedValue([])
    const listApplications = vi.fn().mockResolvedValue([])

    beforeAll(async () => {
      const moduleRef = await Test.createTestingModule({
        controllers: [FinanceReferencesController],
        providers: [
          {
            provide: IAcademicLookupPort,
            useValue: {
              activeAcademicYear: vi.fn(),
              listAcademicYears: vi.fn(),
              listSemesters: vi.fn(),
              listGrades: vi.fn(),
              listClassrooms,
            },
          },
          {
            provide: IStudentLookupPort,
            useValue: {
              searchStudents,
              findStudentIdByUserId: vi.fn(),
              listByIds: vi.fn(),
              searchEnrollments: vi.fn(),
            },
          },
          {
            provide: IAdmissionLookupPort,
            useValue: {
              listApplications,
              findByUserIds: vi.fn(),
            },
          },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({ canActivate: () => true })
        .compile()

      app = moduleRef.createNestApplication({ logger: false })
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
          transformOptions: { enableImplicitConversion: true },
        }),
      )
      await app.listen(0, '127.0.0.1')
      baseUrl = await app.getUrl()
    })

    afterAll(async () => {
      await app.close()
    })

    beforeEach(() => {
      listClassrooms.mockClear()
      searchStudents.mockClear()
      listApplications.mockClear()
    })

    it('normalizes empty query strings and rejects invalid UUIDs or limits', async () => {
      const okStudents = await fetch(
        `${baseUrl}/finance-references/students?search=&status=&gradeId=&classroomId=&limit=%20`,
      )
      expect(okStudents.status).toBe(200)
      expect(searchStudents).toHaveBeenCalledWith({
        search: undefined,
        status: undefined,
        gradeId: undefined,
        classroomId: undefined,
        limit: undefined,
      })

      const okApplicants = await fetch(
        `${baseUrl}/finance-references/applicants?search=&status=&waveId=&limit=%20`,
      )
      expect(okApplicants.status).toBe(200)
      expect(listApplications).toHaveBeenCalledWith({
        search: undefined,
        status: undefined,
        waveId: undefined,
        limit: undefined,
      })

      const okClassrooms = await fetch(
        `${baseUrl}/finance-references/classrooms?academicYearId=&gradeId=`,
      )
      expect(okClassrooms.status).toBe(200)
      expect(listClassrooms).toHaveBeenCalledWith({
        academicYearId: undefined,
        gradeId: undefined,
      })

      const badStudent = await fetch(
        `${baseUrl}/finance-references/students?gradeId=not-a-uuid`,
      )
      expect(badStudent.status).toBe(400)

      const badApplicant = await fetch(
        `${baseUrl}/finance-references/applicants?limit=0`,
      )
      expect(badApplicant.status).toBe(400)

      const badClassroom = await fetch(
        `${baseUrl}/finance-references/classrooms?unknown=1`,
      )
      expect(badClassroom.status).toBe(400)
    })
  })
})
