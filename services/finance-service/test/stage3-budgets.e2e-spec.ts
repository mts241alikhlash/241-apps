import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const VITEST_DEFAULT_DB_URL = 'postgresql://test:test@localhost:5432/test'

function resolveE2eDatabaseUrl(): string {
  if (process.env.FINANCE_E2E_DATABASE_URL) {
    return process.env.FINANCE_E2E_DATABASE_URL
  }
  if (
    process.env.DATABASE_URL &&
    process.env.DATABASE_URL !== VITEST_DEFAULT_DB_URL
  ) {
    const url = new URL(process.env.DATABASE_URL)
    url.pathname = '/finance_e2e'
    return url.toString()
  }
  return 'postgresql://mts241:mts241@localhost:5433/finance_e2e?sslmode=disable'
}

const E2E_DATABASE_URL = resolveE2eDatabaseUrl()
const targetDbName = new URL(E2E_DATABASE_URL).pathname.slice(1)
if (!targetDbName.endsWith('_e2e')) {
  throw new Error(
    `Refusing to run E2E against non-e2e database: ${targetDbName}`,
  )
}

process.env.DATABASE_URL = E2E_DATABASE_URL
process.env.DIRECT_URL = E2E_DATABASE_URL
process.env.SCHOOL_TIME_ZONE ??= 'Asia/Jakarta'
process.env.JWT_SECRET ??= 'e2e-test-jwt-secret-minimum-16-chars'
process.env.IDENTITY_SERVICE_URL ??= 'http://localhost:3000'
process.env.ACADEMIC_SERVICE_URL ??= 'http://localhost:3200'
process.env.STUDENT_SERVICE_URL ??= 'http://localhost:3900'
process.env.ADMISSION_SERVICE_URL ??= 'http://localhost:3700'
process.env.HR_SERVICE_URL ??= 'http://localhost:3800'
process.env.PROVISIONING_SERVICE_TOKEN ??= 'e2e-test-provisioning-token'
process.env.S3_ENDPOINT ??= 'http://localhost:9000'
process.env.S3_BUCKET ??= 'e2e'
process.env.S3_ACCESS_KEY_ID ??= 'e2e'
process.env.S3_SECRET_ACCESS_KEY ??= 'e2e'

import type { Server } from 'node:http'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import ExcelJS from 'exceljs'
import request from 'supertest'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ROUTE_OPTIONS } from '@mts241alikhlash/nest-core/config'
import {
  IIdentityPort,
  type Identity,
} from '@mts241alikhlash/nest-core/identity'
import { seedFinance } from '../prisma/seeds/finance-seed-data.js'
import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/core/database/prisma.service.js'
import { IAcademicLookupPort } from '../src/platform/academic-lookup/academic-lookup.port.js'
import { IAdmissionLookupPort } from '../src/platform/admission-lookup/admission-lookup.port.js'
import {
  IPayrollRunsPort,
  type PayrollRunRef,
} from '../src/platform/payroll-runs/payroll-runs.port.js'
import { ISchoolProfilePort } from '../src/platform/school-profile/school-profile.port.js'
import { formatWibDate, toWibDate } from '../src/shared/domain/date.policy.js'

const ACTOR_IDS = {
  OPERATOR: '11111111-1111-4111-8111-111111111101',
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
  STUDENT: '11111111-1111-4111-8111-111111111105',
} as const

type ActorRole = keyof typeof ACTOR_IDS

const ROLE_IDENTITIES: Record<ActorRole, Identity> = {
  OPERATOR: {
    userId: ACTOR_IDS.OPERATOR,
    identifier: 'operator',
    sessionId: '55555555-5555-4555-8555-555555555501',
    roles: ['OPERATOR'],
    permissions: ['users.read'],
  },
  FINANCE_STAFF: {
    userId: ACTOR_IDS.FINANCE_STAFF,
    identifier: 'tu-keuangan',
    sessionId: '55555555-5555-4555-8555-555555555502',
    roles: ['FINANCE_STAFF'],
    permissions: [
      'finance-dashboards.read',
      'finance-reports.export',
      'finance-budgets.read',
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
      'finance-bills.create',
      'finance-payments.create',
    ],
  },
  TREASURER: {
    userId: ACTOR_IDS.TREASURER,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: [
      'finance-dashboards.read',
      'finance-reports.export',
      'finance-budgets.read',
      'finance-budgets.manage',
      'finance-budgets.approve',
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
      'finance-transactions.approve',
      'finance-transactions.void',
      'finance-bills.read',
      'finance-bills.create',
      'finance-payments.read',
      'finance-payments.create',
      'finance-payments.void',
      'finance-integrations.read',
      'finance-integrations.post',
    ],
  },
  PRINCIPAL: {
    userId: ACTOR_IDS.PRINCIPAL,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['PRINCIPAL'],
    permissions: [
      'finance-dashboards.read',
      'finance-reports.export',
      'finance-budgets.read',
      'finance-transactions.read',
    ],
  },
  STUDENT: {
    userId: ACTOR_IDS.STUDENT,
    identifier: 'santri-1',
    sessionId: '55555555-5555-4555-8555-555555555505',
    roles: ['STUDENT'],
    permissions: ['finance-bills.read-own', 'finance-savings.read-own'],
  },
}

const AY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const APPLICANT_USER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
const APPLICANT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02'

async function ensureE2eDatabaseExists(): Promise<void> {
  const adminUrl = new URL(E2E_DATABASE_URL)
  adminUrl.pathname = '/postgres'
  const localRequire = createRequire(join(process.cwd(), 'package.json'))
  const pgRequire = createRequire(localRequire.resolve('@prisma/adapter-pg'))
  const { Client } = pgRequire('pg') as {
    Client: new (opts: { connectionString: string }) => {
      connect: () => Promise<void>
      query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>
      end: () => Promise<void>
    }
  }
  const client = new Client({ connectionString: adminUrl.toString() })
  await client.connect()
  try {
    const res = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDbName],
    )
    if (res.rows.length === 0) {
      await client.query(`CREATE DATABASE "${targetDbName}"`)
    }
  } finally {
    await client.end()
  }
}

describe('Finance Stage 3 Budgets (RAPBM), Cash-Basis Realization & Over-Budget Soft-Control (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>
  const auditCreate = vi.fn().mockResolvedValue(undefined)

  let cashAccountId: string
  let ppdbPackageId: string
  let ppdbFundId: string
  let ppdbGedungCatId: string
  let ppdbSeragamCatId: string
  let ppdbBukuCatId: string
  let sppFundId: string
  let sppOutflowCatId: string
  let sppGajiCatId: string
  let sppOtherInflowCatId: string
  let tabunganFundId: string
  let payrollFixture: PayrollRunRef[] = []

  const todayWib = toWibDate(new Date(), 'Asia/Jakarta')
  const todayStr = formatWibDate(todayWib)
  const currentYear = Number(todayStr.slice(0, 4))
  const planStartStr = `${currentYear}-01-01`
  const planEndStr = `${currentYear}-12-31`

  beforeAll(async () => {
    await ensureE2eDatabaseExists()
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      stdio: 'pipe',
      env: {
        ...process.env,
        DATABASE_URL: E2E_DATABASE_URL,
        DIRECT_URL: E2E_DATABASE_URL,
      },
    })

    prisma = new PrismaService(
      new ConfigService({
        DATABASE_URL: E2E_DATABASE_URL,
      }),
    )
    await prisma.$connect()

    const dbCheck = await prisma.$queryRaw<{ name: string }[]>`
      SELECT current_database() AS name
    `
    if (!dbCheck[0]?.name.endsWith('_e2e')) {
      throw new Error(
        `Safety check failed: connected database is ${dbCheck[0]?.name ?? 'unknown'}`,
      )
    }

    await seedFinance(prisma)

    const [kasTunai, ppdbPkg, ppdbFund, sppFund, tabunganFund] =
      await Promise.all([
        prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
        prisma.feePackage.findUniqueOrThrow({
          where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
        }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'PPDB' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'TABUNGAN' } }),
      ])

    const [gedungCat, seragamCat, bukuCat, sppOutCat, sppGajiCat, sppOtherCat] =
      await Promise.all([
        prisma.transactionCategory.findUniqueOrThrow({
          where: { fundId_code: { fundId: ppdbFund.id, code: 'GEDUNG_PPDB' } },
        }),
        prisma.transactionCategory.findUniqueOrThrow({
          where: { fundId_code: { fundId: ppdbFund.id, code: 'SERAGAM_PPDB' } },
        }),
        prisma.transactionCategory.findUniqueOrThrow({
          where: { fundId_code: { fundId: ppdbFund.id, code: 'BUKU_PPDB' } },
        }),
        prisma.transactionCategory.findUniqueOrThrow({
          where: {
            fundId_code: { fundId: sppFund.id, code: 'OPERASIONAL_UTILITAS' },
          },
        }),
        prisma.transactionCategory.findUniqueOrThrow({
          where: {
            fundId_code: { fundId: sppFund.id, code: 'GAJI_HONOR_PEGAWAI' },
          },
        }),
        prisma.transactionCategory.findUniqueOrThrow({
          where: {
            fundId_code: { fundId: sppFund.id, code: 'PEMASUKAN_LAINNYA' },
          },
        }),
      ])

    cashAccountId = kasTunai.id
    ppdbPackageId = ppdbPkg.id
    ppdbFundId = ppdbFund.id
    ppdbGedungCatId = gedungCat.id
    ppdbSeragamCatId = seragamCat.id
    ppdbBukuCatId = bukuCat.id
    sppFundId = sppFund.id
    sppOutflowCatId = sppOutCat.id
    sppGajiCatId = sppGajiCat.id
    sppOtherInflowCatId = sppOtherCat.id
    tabunganFundId = tabunganFund.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = {
      OPERATOR: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OPERATOR, type: 'access' })}`,
      FINANCE_STAFF: `Bearer ${jwt.sign({ sub: ACTOR_IDS.FINANCE_STAFF, type: 'access' })}`,
      TREASURER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TREASURER, type: 'access' })}`,
      PRINCIPAL: `Bearer ${jwt.sign({ sub: ACTOR_IDS.PRINCIPAL, type: 'access' })}`,
      STUDENT: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STUDENT, type: 'access' })}`,
    }

    const identityBySub = new Map<string, Identity>(
      Object.values(ROLE_IDENTITIES).map((item) => [item.userId, item]),
    )

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(IIdentityPort)
      .useValue({
        resolve: (accessToken: string) => {
          try {
            const payload = jwt.verify<{ sub: string }>(accessToken)
            return Promise.resolve(identityBySub.get(payload.sub) ?? null)
          } catch {
            return Promise.resolve(null)
          }
        },
      })
      .overrideProvider(IAuditLogPort)
      .useValue({ create: auditCreate })
      .overrideProvider(IAcademicLookupPort)
      .useValue({
        activeAcademicYear: vi
          .fn()
          .mockResolvedValue({ id: AY_ID, name: '2026/2027' }),
        listAcademicYears: vi
          .fn()
          .mockResolvedValue([{ id: AY_ID, name: '2026/2027' }]),
        listSemesters: vi.fn().mockResolvedValue([]),
        listGrades: vi.fn().mockResolvedValue([]),
        listClassrooms: vi.fn().mockResolvedValue([]),
      })
      .overrideProvider(IAdmissionLookupPort)
      .useValue({
        listApplications: vi.fn().mockResolvedValue([]),
        findByUserIds: vi.fn((userIds: readonly string[]) =>
          Promise.resolve(
            userIds.includes(APPLICANT_USER_ID)
              ? [
                  {
                    id: APPLICANT_ID,
                    userId: APPLICANT_USER_ID,
                    registrationNumber: 'PPDB-2026-001',
                    fullName: 'Calon Santri Satu',
                    waveId: 'wave-1',
                    waveName: 'Gelombang 1',
                    status: 'ACCEPTED',
                  },
                ]
              : [],
          ),
        ),
      })
      .overrideProvider(IPayrollRunsPort)
      .useValue({
        listRuns: vi.fn((query?: { status?: string; year?: number }) => {
          const rows = payrollFixture.filter((row) => {
            if (query?.status && row.status !== query.status) return false
            if (query?.year !== undefined && row.year !== query.year) {
              return false
            }
            return true
          })
          return Promise.resolve(rows)
        }),
      })
      .overrideProvider(ISchoolProfilePort)
      .useValue({
        getProfile: vi.fn().mockResolvedValue({
          name: 'MTs Persis 241 Al-Ikhlash',
          email: 'info@mts241.sch.id',
          phone: '0262-123456',
          nsm: '121232050001',
          npsn: '20277777',
          address: 'Jl. Raya Garut No. 241',
        }),
      })
      .compile()

    app = moduleRef.createNestApplication({ ...ROUTE_OPTIONS })
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    )
    await app.init()
    server = app.getHttpServer() as Server
  }, 60_000)

  async function truncateMutableTables(): Promise<void> {
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "budget_lines",
        "budget_plans",
        "student_savings_transactions",
        "student_savings_accounts",
        "student_payment_allocations",
        "student_payments",
        "student_bill_adjustments",
        "student_bill_items",
        "student_bills",
        "student_fee_concessions",
        "cash_transactions",
        "finance_proof_files",
        "cash_transfers",
        "fund_transfers",
        "journal_lines",
        "journal_entries",
        "document_sequences",
        "fiscal_periods"
      RESTART IDENTITY CASCADE
    `)
  }

  beforeEach(async () => {
    auditCreate.mockClear()
    payrollFixture = []
    await truncateMutableTables()
  })

  afterAll(async () => {
    if (prisma) {
      await truncateMutableTables()
    }
    if (app) {
      await app.close()
    }
    if (prisma) {
      await prisma.$disconnect()
    }
  })

  it('enforces RBAC and budget configuration validation on /finance-budgets', async () => {
    await request(server)
      .get('/finance-budgets')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/finance-budgets')
      .set('Authorization', tokens.STUDENT)
      .expect(403)

    await request(server)
      .get('/finance-budgets')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    await request(server)
      .get('/finance-budgets')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM Staff Attempt',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 200_000,
          },
        ],
      })
      .expect(403)

    await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'Invalid Range',
        startDate: planEndStr,
        endDate: planStartStr,
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 200_000,
          },
        ],
      })
      .expect(400)

    await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'Invalid Savings Fund',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: tabunganFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 200_000,
          },
        ],
      })
      .expect(409)

    await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'Wrong Category Fund',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: ppdbFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 200_000,
          },
        ],
      })
      .expect(400)

    const dashEmpty = await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(dashEmpty.body.data.activeBudgetAbsorptionPercent).toBeNull()
    expect(dashEmpty.body.data.overBudgetCategoriesCount).toBe(0)
  })

  it('supersedes v1 atomically when approving v2 revision and preserves partial unique index', async () => {
    const createRes = await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM 2026/2027',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 500_000,
            note: 'Pagu awal',
          },
        ],
      })
      .expect(201)

    const v1Id = createRes.body.data.id as string
    expect(createRes.body.data.version).toBe(1)
    expect(createRes.body.data.status).toBe('DRAFT')

    await request(server)
      .post(`/finance-budgets/${v1Id}/approve`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(403)

    const approveV1Res = await request(server)
      .post(`/finance-budgets/${v1Id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(approveV1Res.body.data.status).toBe('APPROVED')

    const editApprovedRes = await request(server)
      .patch(`/finance-budgets/${v1Id}`)
      .set('Authorization', tokens.TREASURER)
      .send({ name: 'Should fail' })
      .expect(409)
    expect(editApprovedRes.body.code).toBe('BUDGET_PLAN_NOT_DRAFT')

    const reviseRes = await request(server)
      .post(`/finance-budgets/${v1Id}/revise`)
      .set('Authorization', tokens.TREASURER)
      .expect(201)
    const v2Id = reviseRes.body.data.id as string
    expect(reviseRes.body.data.version).toBe(2)
    expect(reviseRes.body.data.status).toBe('DRAFT')
    expect(reviseRes.body.data.lines).toHaveLength(1)

    await request(server)
      .patch(`/finance-budgets/${v2Id}`)
      .set('Authorization', tokens.TREASURER)
      .send({
        name: 'RAPBM 2026/2027 Revisi 1',
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 750_000,
            note: 'Penyesuaian pagu',
          },
        ],
      })
      .expect(200)

    const approveV2Res = await request(server)
      .post(`/finance-budgets/${v2Id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(approveV2Res.body.data.status).toBe('APPROVED')
    expect(approveV2Res.body.data.version).toBe(2)

    const v1AfterRes = await request(server)
      .get(`/finance-budgets/${v1Id}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(v1AfterRes.body.data.status).toBe('SUPERSEDED')

    const approvedInDb = await prisma.budgetPlan.findMany({
      where: { academicYearId: AY_ID, status: 'APPROVED' },
    })
    expect(approvedInDb).toHaveLength(1)
    expect(approvedInDb[0].id).toBe(v2Id)
  })

  it('computes cash-basis INFLOW realization (Rp 300k paid vs Rp 1.5M PPDB bill), enforces over-budget soft-control, exports xlsx, and updates dashboard', async () => {
    const planRes = await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM Operasional & PPDB',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: ppdbFundId,
            categoryId: ppdbGedungCatId,
            plannedAmount: 900_000,
          },
          {
            fundId: ppdbFundId,
            categoryId: ppdbSeragamCatId,
            plannedAmount: 400_000,
          },
          {
            fundId: ppdbFundId,
            categoryId: ppdbBukuCatId,
            plannedAmount: 200_000,
          },
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 200_000,
          },
        ],
      })
      .expect(201)
    const planId = planRes.body.data.id as string

    await request(server)
      .post(`/finance-budgets/${planId}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)

    const billRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feePackageId: ppdbPackageId,
        academicYearId: AY_ID,
        issueDate: todayStr,
      })
      .expect(201)
    expect(billRes.body.data.totalAmount).toBe(1_500_000)

    const realAfterBill = await request(server)
      .get(`/finance-budgets/${planId}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realAfterBill.body.data.totals.plannedInflow).toBe(1_500_000)
    expect(realAfterBill.body.data.totals.realizedInflow).toBe(0)

    const gedungItem = (
      billRes.body.data.items as { id: string; categoryId: string }[]
    ).find((item) => item.categoryId === ppdbGedungCatId)!

    const payRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: APPLICANT_USER_ID,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: billRes.body.data.id,
            billItemId: gedungItem.id,
            amount: 300_000,
          },
        ],
      })
      .expect(201)
    expect(payRes.body.data.totalAmount).toBe(300_000)

    const realAfterPay = await request(server)
      .get(`/finance-budgets/${planId}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realAfterPay.body.data.totals.plannedInflow).toBe(1_500_000)
    expect(realAfterPay.body.data.totals.realizedInflow).toBe(300_000)
    expect(realAfterPay.body.data.totals.inflowRealizationPercent).toBe(20)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'INFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOtherInflowCatId,
        amount: 1_000_000,
        description: 'Dana awal SPP untuk uji pagu',
      })
      .expect(201)

    const underBudgetRes = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 150_000,
        description: 'Listrik bulan berjalan',
        submitImmediately: true,
      })
      .expect(201)
    await request(server)
      .post(`/finance-transactions/${underBudgetRes.body.data.id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)

    const pendingOverRes = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 100_000,
        description: 'Internet melebihi pagu',
        submitImmediately: true,
      })
      .expect(201)

    const blockedApprove = await request(server)
      .post(`/finance-transactions/${pendingOverRes.body.data.id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .send({})
      .expect(409)
    expect(blockedApprove.body.code).toBe('OVER_BUDGET_CONFIRMATION_REQUIRED')

    const stillPending = await request(server)
      .get(`/finance-transactions/${pendingOverRes.body.data.id}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(stillPending.body.data.status).toBe('PENDING_APPROVAL')
    expect(stillPending.body.data.journalEntryId).toBeNull()

    auditCreate.mockClear()
    const confirmedApprove = await request(server)
      .post(`/finance-transactions/${pendingOverRes.body.data.id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .send({ confirmOverBudget: true })
      .expect(200)
    expect(confirmedApprove.body.data.status).toBe('APPROVED')
    expect(confirmedApprove.body.data.budgetWarningConfirmed).toBe(true)
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        resourceId: pendingOverRes.body.data.id,
        metadata: expect.objectContaining({
          budgetWarningConfirmed: true,
          budgetPlanId: planId,
        }),
      }),
    )

    const blockedImmediate = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.TREASURER)
      .send({
        direction: 'OUTFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 50_000,
        description: 'Approve langsung over budget',
        approveImmediately: true,
      })
      .expect(409)
    expect(blockedImmediate.body.code).toBe('OVER_BUDGET_CONFIRMATION_REQUIRED')

    const confirmedImmediate = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.TREASURER)
      .send({
        direction: 'OUTFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 50_000,
        description: 'Approve langsung terkonfirmasi',
        approveImmediately: true,
        confirmOverBudget: true,
      })
      .expect(201)
    expect(confirmedImmediate.body.data.status).toBe('APPROVED')
    expect(confirmedImmediate.body.data.budgetWarningConfirmed).toBe(true)

    const finalRealization = await request(server)
      .get(`/finance-budgets/${planId}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(finalRealization.body.data.totals.plannedOutflow).toBe(200_000)
    expect(finalRealization.body.data.totals.realizedOutflow).toBe(300_000)
    expect(finalRealization.body.data.totals.outflowAbsorptionPercent).toBe(150)
    expect(finalRealization.body.data.totals.overBudgetCategoriesCount).toBe(1)
    expect(finalRealization.body.data.totals.unbudgetedInflow).toBe(1_000_000)
    expect(finalRealization.body.data.unbudgetedLines).toHaveLength(1)

    const dashRes = await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(dashRes.body.data.activeBudgetAbsorptionPercent).toBe(150)
    expect(dashRes.body.data.overBudgetCategoriesCount).toBe(1)

    const exportRes = await request(server)
      .get(`/finance-budgets/${planId}/realization/export`)
      .set('Authorization', tokens.PRINCIPAL)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => callback(null, Buffer.concat(chunks)))
      })
      .expect(200)
    expect(exportRes.headers['x-content-type-options']).toBe('nosniff')
    expect(exportRes.headers['cache-control']).toBe('no-store')
    const buf = exportRes.body as Buffer
    expect(buf.subarray(0, 2).toString('utf8')).toBe('PK')

    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf as unknown as ExcelJS.Buffer)
    const sheet = wb.worksheets[0]
    expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
    expect(sheet.getCell(2, 1).text).toContain('20277777')
    expect(sheet.getCell(3, 1).text).toContain('REALISASI ANGGARAN')

    await request(server)
      .post(`/finance-transactions/${pendingOverRes.body.data.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Koreksi realisasi anggaran' })
      .expect(200)

    const realizationAfterVoid = await request(server)
      .get(`/finance-budgets/${planId}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realizationAfterVoid.body.data.totals.realizedOutflow).toBe(200_000)
    expect(realizationAfterVoid.body.data.totals.outflowAbsorptionPercent).toBe(
      100,
    )
    expect(
      realizationAfterVoid.body.data.totals.overBudgetCategoriesCount,
    ).toBe(0)

    const dashAfterVoid = await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(dashAfterVoid.body.data.activeBudgetAbsorptionPercent).toBe(100)
    expect(dashAfterVoid.body.data.overBudgetCategoriesCount).toBe(0)
  })

  it('attributes negative PAYROLL_IMPORT recovery with revenue account 4109 to INFLOW budget realization', async () => {
    const runOrigId = 'cccccccc-cccc-4ccc-8ccc-cccccccccc11'
    const runAdjDownId = 'cccccccc-cccc-4ccc-8ccc-cccccccccc12'

    const origRun: PayrollRunRef = {
      id: runOrigId,
      year: currentYear,
      month: 11,
      kind: 'ORIGINAL',
      sequence: 1,
      status: 'APPROVED',
      note: 'Gaji Nov',
      approvedAt: `${currentYear}-11-25T02:00:00.000Z`,
      createdAt: `${currentYear}-11-25T01:00:00.000Z`,
      totals: {
        employeeCount: 10,
        gross: '1000000.00',
        deductions: '0.00',
        net: '1000000.00',
      },
    }
    const adjDownRun: PayrollRunRef = {
      id: runAdjDownId,
      year: currentYear,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 1,
      status: 'APPROVED',
      note: 'Koreksi turun gaji Nov',
      approvedAt: `${currentYear}-11-26T02:00:00.000Z`,
      createdAt: `${currentYear}-11-26T01:00:00.000Z`,
      totals: {
        employeeCount: 10,
        gross: '800000.00',
        deductions: '0.00',
        net: '800000.00',
      },
    }
    payrollFixture = [origRun]

    const planRes = await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM Gaji & Pemulihan',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOtherInflowCatId,
            plannedAmount: 500_000,
          },
          {
            fundId: sppFundId,
            categoryId: sppGajiCatId,
            plannedAmount: 1_200_000,
          },
        ],
      })
      .expect(201)
    const planId = planRes.body.data.id as string

    await request(server)
      .post(`/finance-budgets/${planId}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'INFLOW',
        transactionDate: todayStr,
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOtherInflowCatId,
        amount: 2_000_000,
        description: 'Saldo awal untuk gaji',
      })
      .expect(201)

    await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: runOrigId,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 1_000_000 }],
      })
      .expect(201)

    payrollFixture = [origRun, adjDownRun]

    await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: runAdjDownId,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
        recoveryAccountCode: '4109',
      })
      .expect(201)

    const realRes = await request(server)
      .get(`/finance-budgets/${planId}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    const lines = realRes.body.data.lines as {
      categoryId: string
      realizedAmount: number
    }[]
    const inflowRecoveryLine = lines.find(
      (line) => line.categoryId === sppOtherInflowCatId,
    )!
    const gajiLine = lines.find((line) => line.categoryId === sppGajiCatId)!

    expect(inflowRecoveryLine.realizedAmount).toBe(2_200_000)
    expect(gajiLine.realizedAmount).toBe(1_000_000)
    expect(realRes.body.data.totals.realizedInflow).toBe(2_200_000)
    expect(realRes.body.data.totals.realizedOutflow).toBe(1_000_000)

    const dashAfterRecovery = await request(server)
      .get(`/finance-dashboard?year=${currentYear}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    const currentMonthKey = todayStr.slice(0, 7)
    const currentMonthFlow = (
      dashAfterRecovery.body.data.monthlySeries as {
        month: string
        inflow: number
        outflow: number
        net: number
      }[]
    ).find((point) => point.month === currentMonthKey)

    expect(currentMonthFlow).toMatchObject({
      month: currentMonthKey,
      inflow: 2_200_000,
      outflow: 1_000_000,
      net: 1_200_000,
    })
  })
})
