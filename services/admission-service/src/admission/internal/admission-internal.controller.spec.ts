import { randomUUID } from 'node:crypto'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { IAdmissionApplicationRepository } from '../application/domain/repositories/admission-application-repository.js'
import { AdmissionInternalController } from './admission-internal.controller.js'

describe('AdmissionInternalController', () => {
  let app: INestApplication
  let baseUrl: string
  const findAll = vi.fn()
  const findManyByUserIds = vi.fn()

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdmissionInternalController],
      providers: [
        {
          provide: IAdmissionApplicationRepository,
          useValue: { findAll, findManyByUserIds },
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
    findAll.mockReset()
    findManyByUserIds.mockReset()
  })

  it('lists applications with optional filters and maps response shape', async () => {
    const id = randomUUID()
    const userId = randomUUID()
    const waveId = randomUUID()
    const targetGradeId = randomUUID()
    findAll.mockResolvedValue({
      data: [
        {
          id,
          userId,
          registrationNumber: 'PPDB-2026-001',
          fullName: 'Budi Santoso',
          status: 'ACCEPTED',
          waveId,
          wave: { id: waveId, name: 'Gelombang 1', code: 'G1' },
          targetGradeId,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    })

    const response = await fetch(
      `${baseUrl}/admissions/internal/applications?search=Budi&status=ACCEPTED&waveId=${waveId}&limit=20`,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          id,
          userId,
          registrationNumber: 'PPDB-2026-001',
          fullName: 'Budi Santoso',
          status: 'ACCEPTED',
          waveId,
          waveName: 'Gelombang 1',
          targetGradeId,
        },
      ],
    })
    expect(findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: 'Budi',
      status: 'ACCEPTED',
      waveId,
    })
  })

  it('defaults limit to 50 and accepts empty query strings', async () => {
    findAll.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 50,
    })

    const response = await fetch(
      `${baseUrl}/admissions/internal/applications?search=&status=&waveId=&limit=`,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ data: [] })
    expect(findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 50,
    })
  })

  it('rejects invalid waveId or status on search', async () => {
    const badWave = await fetch(
      `${baseUrl}/admissions/internal/applications?waveId=invalid`,
    )
    const badStatus = await fetch(
      `${baseUrl}/admissions/internal/applications?status=BOGUS`,
    )

    expect(badWave.status).toBe(400)
    expect(badStatus.status).toBe(400)
    expect(findAll).not.toHaveBeenCalled()
  })

  it('looks up applications by userIds', async () => {
    const id = randomUUID()
    const userId = randomUUID()
    const waveId = randomUUID()
    findManyByUserIds.mockResolvedValue([
      {
        id,
        userId,
        registrationNumber: 'PPDB-2026-002',
        fullName: 'Siti Aminah',
        status: 'ENROLLED',
        waveId,
        wave: { id: waveId, name: 'Gelombang 1', code: 'G1' },
        targetGradeId: null,
      },
    ])

    const response = await fetch(
      `${baseUrl}/admissions/internal/applications/by-users`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userIds: [userId] }),
      },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          id,
          userId,
          registrationNumber: 'PPDB-2026-002',
          fullName: 'Siti Aminah',
          status: 'ENROLLED',
          waveId,
          waveName: 'Gelombang 1',
          targetGradeId: null,
        },
      ],
    })
    expect(findManyByUserIds).toHaveBeenCalledWith([userId])
  })

  it('accepts empty userIds array and rejects non-uuid or oversized userIds', async () => {
    findManyByUserIds.mockResolvedValue([])

    const emptyRes = await fetch(
      `${baseUrl}/admissions/internal/applications/by-users`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userIds: [] }),
      },
    )
    const badUuidRes = await fetch(
      `${baseUrl}/admissions/internal/applications/by-users`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userIds: ['not-a-uuid'] }),
      },
    )
    const tooManyRes = await fetch(
      `${baseUrl}/admissions/internal/applications/by-users`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          userIds: Array.from({ length: 501 }, () => randomUUID()),
        }),
      },
    )

    expect(emptyRes.status).toBe(200)
    await expect(emptyRes.json()).resolves.toEqual({ data: [] })
    expect(badUuidRes.status).toBe(400)
    expect(tooManyRes.status).toBe(400)
  })
})
