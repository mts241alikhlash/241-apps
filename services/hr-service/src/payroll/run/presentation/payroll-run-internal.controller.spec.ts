import { randomUUID } from 'node:crypto'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { plainToInstance } from 'class-transformer'
import { validateSync } from 'class-validator'
import { IPayrollRunRepository } from '../domain/interfaces/payroll-run-repository.interface.js'
import { PayrollRunQueryDto } from '../dto/request/payroll-run-query.dto.js'
import { PayrollRunInternalController } from './payroll-run-internal.controller.js'

const TOKEN = 'test-provisioning-token'

describe('PayrollRunInternalController', () => {
  let app: INestApplication
  let baseUrl: string
  const findAll = vi.fn()

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PayrollRunInternalController],
      providers: [
        {
          provide: IPayrollRunRepository,
          useValue: { findAll },
        },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) =>
              key === 'PROVISIONING_SERVICE_TOKEN' ? TOKEN : undefined,
          },
        },
      ],
    }).compile()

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
  })

  it('rejects requests without a valid provisioning token with 401', async () => {
    const missing = await fetch(`${baseUrl}/payroll/internal/runs`)
    const wrong = await fetch(`${baseUrl}/payroll/internal/runs`, {
      headers: { 'x-provisioning-token': 'wrong-token' },
    })

    expect(missing.status).toBe(401)
    expect(wrong.status).toBe(401)
    expect(findAll).not.toHaveBeenCalled()
  })

  it('lists payroll runs filtered by status and year and maps response DTO', async () => {
    const id = randomUUID()
    const createdById = randomUUID()
    const approvedById = randomUUID()
    findAll.mockResolvedValue([
      {
        id,
        year: 2026,
        month: 11,
        kind: 'ORIGINAL',
        sequence: 1,
        status: 'APPROVED',
        roundingRule: 'HALF_UP_100',
        note: 'November payroll',
        submittedAt: new Date('2026-11-28T09:00:00.000Z'),
        approvedAt: new Date('2026-11-29T10:00:00.000Z'),
        createdAt: new Date('2026-11-27T08:00:00.000Z'),
        totals: {
          employeeCount: 40,
          gross: '150000000',
          deductions: '5000000',
          net: '145000000',
        },
        createdBy: { id: createdById, displayName: 'TU Keuangan' },
        submittedBy: { id: createdById, displayName: 'TU Keuangan' },
        approvedBy: { id: approvedById, displayName: 'Kepala Madrasah' },
      },
    ])

    const response = await fetch(
      `${baseUrl}/payroll/internal/runs?status=APPROVED&year=2026`,
      { headers: { 'x-provisioning-token': TOKEN } },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          id,
          year: 2026,
          month: 11,
          kind: 'ORIGINAL',
          sequence: 1,
          status: 'APPROVED',
          roundingRule: 'HALF_UP_100',
          note: 'November payroll',
          submittedAt: '2026-11-28T09:00:00.000Z',
          approvedAt: '2026-11-29T10:00:00.000Z',
          createdAt: '2026-11-27T08:00:00.000Z',
          totals: {
            employeeCount: 40,
            gross: '150000000',
            deductions: '5000000',
            net: '145000000',
          },
          createdBy: { id: createdById, displayName: 'TU Keuangan' },
          submittedBy: { id: createdById, displayName: 'TU Keuangan' },
          approvedBy: { id: approvedById, displayName: 'Kepala Madrasah' },
        },
      ],
    })
    expect(findAll).toHaveBeenCalledWith({ status: 'APPROVED', year: 2026 })
  })

  it('normalizes empty year and status query params', async () => {
    findAll.mockResolvedValue([])

    const response = await fetch(
      `${baseUrl}/payroll/internal/runs?status=APPROVED&year=`,
      { headers: { 'x-provisioning-token': TOKEN } },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ data: [] })
    expect(findAll).toHaveBeenCalledWith({ status: 'APPROVED' })
  })

  it('rejects invalid status, non-integer year, or array year with 400', async () => {
    const badStatus = await fetch(
      `${baseUrl}/payroll/internal/runs?status=BOGUS`,
      { headers: { 'x-provisioning-token': TOKEN } },
    )
    const badYear = await fetch(`${baseUrl}/payroll/internal/runs?year=abc`, {
      headers: { 'x-provisioning-token': TOKEN },
    })
    const badYearArray = await fetch(
      `${baseUrl}/payroll/internal/runs?year[]=2026`,
      { headers: { 'x-provisioning-token': TOKEN } },
    )

    expect(badStatus.status).toBe(400)
    expect(badYear.status).toBe(400)
    expect(badYearArray.status).toBe(400)
    expect(
      validateSync(plainToInstance(PayrollRunQueryDto, { year: ['2026'] }))
        .length,
    ).toBeGreaterThan(0)
    expect(findAll).not.toHaveBeenCalled()
  })
})
