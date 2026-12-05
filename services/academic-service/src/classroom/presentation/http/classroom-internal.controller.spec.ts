import { randomUUID } from 'node:crypto'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { IClassroomRepository } from '../../domain/repositories/classroom.repository.js'
import { IClassroomStructureRepository } from '../../domain/repositories/classroom-structure.repository.js'
import { IClassroomSupervisorRepository } from '../../domain/repositories/classroom-supervisor.repository.js'
import { ITeachingAssignmentRepository } from '../../../teaching-assignment/domain/repositories/teaching-assignment.repository.js'
import { ClassroomInternalController } from './classroom-internal.controller.js'

describe('ClassroomInternalController.list', () => {
  let app: INestApplication
  let baseUrl: string
  const listDetails = vi.fn()

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ClassroomInternalController],
      providers: [
        { provide: IClassroomRepository, useValue: { listDetails } },
        { provide: IClassroomStructureRepository, useValue: {} },
        { provide: IClassroomSupervisorRepository, useValue: {} },
        { provide: ITeachingAssignmentRepository, useValue: {} },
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
    listDetails.mockReset()
  })

  it('lists active classrooms filtered by academicYearId and gradeId', async () => {
    const academicYearId = randomUUID()
    const gradeId = randomUUID()
    const classroomId = randomUUID()
    listDetails.mockResolvedValue([
      {
        id: classroomId,
        code: '7A',
        name: 'Kelas 7A',
        gradeId,
        academicYearId,
        capacity: 32,
        grade: { level: 7, name: 'Kelas 7' },
      },
    ])

    const response = await fetch(
      `${baseUrl}/classrooms/list?academicYearId=${academicYearId}&gradeId=${gradeId}`,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          id: classroomId,
          code: '7A',
          name: 'Kelas 7A',
          gradeId,
          academicYearId,
          capacity: 32,
          gradeLevel: 7,
          gradeName: 'Kelas 7',
        },
      ],
    })
    expect(listDetails).toHaveBeenCalledWith({ academicYearId, gradeId })
  })

  it('accepts omitted or empty filter params', async () => {
    listDetails.mockResolvedValue([])

    const response = await fetch(
      `${baseUrl}/classrooms/list?academicYearId=&gradeId=`,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ data: [] })
    expect(listDetails).toHaveBeenCalledWith({})
  })

  it('rejects non-uuid academicYearId or gradeId', async () => {
    const response = await fetch(
      `${baseUrl}/classrooms/list?academicYearId=bad-uuid`,
    )

    expect(response.status).toBe(400)
    expect(listDetails).not.toHaveBeenCalled()
  })
})
