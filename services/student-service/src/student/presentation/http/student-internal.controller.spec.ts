import { randomUUID } from 'node:crypto'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { GetStudentBiodataUseCase } from '../../application/use-cases/get-student-biodata/get-student-biodata.use-case.js'
import { GetStudentPublicSummaryUseCase } from '../../application/use-cases/get-student-public-summary/get-student-public-summary.use-case.js'
import { GetParticipantNumberUseCase } from '../../application/use-cases/get-participant-number/get-participant-number.use-case.js'
import { IssueParticipantNumbersUseCase } from '../../application/use-cases/issue-participant-numbers/issue-participant-numbers.use-case.js'
import { ListParticipantNumbersUseCase } from '../../application/use-cases/list-participant-numbers/list-participant-numbers.use-case.js'
import { IStudentIdentityReadPort } from '../../domain/repositories/student-identity-read.port.js'
import { IStudentRepository } from '../../domain/repositories/student.repository.js'
import { StudentInternalController } from './student-internal.controller.js'

describe('StudentInternalController', () => {
  let app: INestApplication
  let baseUrl: string
  const listParticipantNumbers = { execute: vi.fn() }
  const studentFindAll = vi.fn()
  const studentListDirectory = vi.fn()
  const getStudentPublicSummary = { execute: vi.fn() }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [StudentInternalController],
      providers: [
        {
          provide: IStudentIdentityReadPort,
          useValue: { listDirectory: studentListDirectory },
        },
        { provide: IStudentRepository, useValue: { findAll: studentFindAll } },
        { provide: GetStudentBiodataUseCase, useValue: {} },
        { provide: GetParticipantNumberUseCase, useValue: {} },
        { provide: IssueParticipantNumbersUseCase, useValue: {} },
        {
          provide: ListParticipantNumbersUseCase,
          useValue: listParticipantNumbers,
        },
        {
          provide: GetStudentPublicSummaryUseCase,
          useValue: getStudentPublicSummary,
        },
      ],
    })
      .overrideGuard(ProvisioningTokenGuard)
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
    listParticipantNumbers.execute.mockReset()
    studentFindAll.mockReset()
    studentListDirectory.mockReset()
    getStudentPublicSummary.execute.mockReset()
  })

  describe('bulk participant numbers', () => {
    function lookup(body: unknown) {
      return fetch(`${baseUrl}/students/participant-numbers/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    }

    it('answers the wrapped list for a valid call', async () => {
      const semesterId = randomUUID()
      const studentId = randomUUID()
      listParticipantNumbers.execute.mockResolvedValue([
        { studentId, number: '241-261-08-001' },
      ])

      const response = await lookup({
        semesterId,
        studentIds: [studentId, randomUUID()],
      })

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({
        data: [{ studentId, number: '241-261-08-001' }],
      })
      expect(listParticipantNumbers.execute).toHaveBeenCalledWith(
        expect.arrayContaining([studentId]),
        semesterId,
      )
    })

    it('accepts exactly 500 ids', async () => {
      const ids = Array.from({ length: 500 }, () => randomUUID())
      listParticipantNumbers.execute.mockResolvedValue([])

      const response = await lookup({
        semesterId: randomUUID(),
        studentIds: ids,
      })

      expect(response.status).toBe(200)
      expect(listParticipantNumbers.execute).toHaveBeenCalledWith(
        ids,
        expect.any(String),
      )
    })

    it('refuses more than 500 ids', async () => {
      const response = await lookup({
        semesterId: randomUUID(),
        studentIds: Array.from({ length: 501 }, () => randomUUID()),
      })

      expect(response.status).toBe(400)
      expect(listParticipantNumbers.execute).not.toHaveBeenCalled()
    })

    it('refuses an empty id list', async () => {
      const response = await lookup({
        semesterId: randomUUID(),
        studentIds: [],
      })

      expect(response.status).toBe(400)
      expect(listParticipantNumbers.execute).not.toHaveBeenCalled()
    })

    it('refuses a non-uuid id', async () => {
      const response = await lookup({
        semesterId: randomUUID(),
        studentIds: [randomUUID(), 'not-a-uuid'],
      })

      expect(response.status).toBe(400)
      expect(listParticipantNumbers.execute).not.toHaveBeenCalled()
    })

    it('refuses a missing semesterId', async () => {
      const response = await lookup({ studentIds: [randomUUID()] })

      expect(response.status).toBe(400)
      expect(listParticipantNumbers.execute).not.toHaveBeenCalled()
    })

    it('refuses a missing studentIds', async () => {
      const response = await lookup({ semesterId: randomUUID() })

      expect(response.status).toBe(400)
      expect(listParticipantNumbers.execute).not.toHaveBeenCalled()
    })
  })

  describe('internal search', () => {
    it('searches students with optional filters and maps response items', async () => {
      const studentId = randomUUID()
      const userId = randomUUID()
      const gradeId = randomUUID()
      const classroomId = randomUUID()
      studentFindAll.mockResolvedValue({
        data: [
          {
            id: studentId,
            userId,
            nis: '241001',
            nisn: '0098765432',
            status: 'ACTIVE',
            gradeId,
            grade: { id: gradeId, name: 'Kelas 7', level: 7 },
            user: {
              id: userId,
              identifier: '241001',
              isActive: true,
              profile: { name: 'Ahmad Fauzi' },
            },
          },
        ],
        total: 1,
        page: 1,
        limit: 25,
      })

      const response = await fetch(
        `${baseUrl}/students/internal/search?search=Ahmad&status=ACTIVE&gradeId=${gradeId}&classroomId=${classroomId}&limit=25`,
      )

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({
        data: [
          {
            id: studentId,
            userId,
            nis: '241001',
            nisn: '0098765432',
            status: 'ACTIVE',
            gradeId,
            gradeName: 'Kelas 7',
            fullName: 'Ahmad Fauzi',
          },
        ],
      })
      expect(studentFindAll).toHaveBeenCalledWith({
        page: 1,
        limit: 25,
        search: 'Ahmad',
        status: 'ACTIVE',
        gradeId,
        classroomId,
      })
    })

    it('defaults limit to 50 and accepts empty query params', async () => {
      studentFindAll.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 50,
      })

      const response = await fetch(
        `${baseUrl}/students/internal/search?search=&status=&gradeId=&classroomId=&limit=`,
      )

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({ data: [] })
      expect(studentFindAll).toHaveBeenCalledWith({
        page: 1,
        limit: 50,
      })
    })

    it('rejects invalid gradeId or status', async () => {
      const badGrade = await fetch(
        `${baseUrl}/students/internal/search?gradeId=not-a-uuid`,
      )
      const badStatus = await fetch(
        `${baseUrl}/students/internal/search?status=UNKNOWN`,
      )

      expect(badGrade.status).toBe(400)
      expect(badStatus.status).toBe(400)
      expect(studentFindAll).not.toHaveBeenCalled()
    })
  })

  it('returns active and graduated student counts on GET /students/public-summary', async () => {
    getStudentPublicSummary.execute.mockResolvedValue({
      activeStudentCount: 320,
      graduatedStudentCount: 940,
    })

    const response = await fetch(`${baseUrl}/students/public-summary`)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: {
        activeStudentCount: 320,
        graduatedStudentCount: 940,
      },
    })
    expect(getStudentPublicSummary.execute).toHaveBeenCalledTimes(1)
  })

  describe('directory', () => {
    it('returns student directory filtered by status=ACTIVE', async () => {
      const studentId = randomUUID()
      const userId = randomUUID()
      const classroomId = randomUUID()
      studentListDirectory.mockResolvedValue([
        {
          id: studentId,
          userId,
          nis: '241001',
          nisn: '0098765432',
          activeClassroomId: classroomId,
        },
      ])

      const response = await fetch(
        `${baseUrl}/students/directory?status=ACTIVE`,
      )

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({
        data: [
          {
            id: studentId,
            userId,
            nis: '241001',
            nisn: '0098765432',
            activeClassroomId: classroomId,
          },
        ],
      })
      expect(studentListDirectory).toHaveBeenCalledWith('ACTIVE')
    })

    it('accepts omitted or empty status and rejects invalid status', async () => {
      studentListDirectory.mockResolvedValue([])

      const allResponse = await fetch(`${baseUrl}/students/directory`)
      const emptyResponse = await fetch(`${baseUrl}/students/directory?status=`)
      const badResponse = await fetch(
        `${baseUrl}/students/directory?status=UNKNOWN`,
      )

      expect(allResponse.status).toBe(200)
      expect(emptyResponse.status).toBe(200)
      expect(badResponse.status).toBe(400)
      expect(studentListDirectory).toHaveBeenCalledTimes(2)
      expect(studentListDirectory).toHaveBeenNthCalledWith(1, undefined)
      expect(studentListDirectory).toHaveBeenNthCalledWith(2, undefined)
    })
  })
})
