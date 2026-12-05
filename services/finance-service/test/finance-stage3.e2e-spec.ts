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
  type AdmissionPaymentRef,
  IAdmissionPaymentsPort,
} from '../src/platform/admission-payments/admission-payments.port.js'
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
  BUDGET_READ_NO_EXPORT: '11111111-1111-4111-8111-111111111106',
} as const

type ActorRole = keyof typeof ACTOR_IDS

const FINANCE_STAFF_PERMISSIONS = [
  'finance-dashboards.read',
  'finance-accounts.read',
  'finance-funds.read',
  'finance-periods.read',
  'finance-transactions.read',
  'finance-transactions.create',
  'finance-transactions.submit',
  'finance-fund-transfers.read',
  'finance-journals.read',
  'finance-reports.read',
  'finance-reports.export',
  'finance-fee-configs.read',
  'finance-bills.read',
  'finance-bills.create',
  'finance-payments.read',
  'finance-payments.create',
  'finance-savings.read',
  'finance-savings.transact',
  'finance-integrations.read',
  'finance-budgets.read',
]

const TREASURER_PERMISSIONS = [
  ...FINANCE_STAFF_PERMISSIONS,
  'finance-accounts.manage',
  'finance-funds.manage',
  'finance-periods.close',
  'finance-periods.reopen',
  'finance-transactions.approve',
  'finance-transactions.void',
  'finance-fund-transfers.manage',
  'finance-journals.manage',
  'finance-fee-configs.manage',
  'finance-bills.adjust',
  'finance-bills.void',
  'finance-payments.void',
  'finance-savings.void',
  'finance-integrations.post',
  'finance-budgets.manage',
  'finance-budgets.approve',
]

const PRINCIPAL_PERMISSIONS = [
  'finance-dashboards.read',
  'finance-accounts.read',
  'finance-funds.read',
  'finance-periods.read',
  'finance-transactions.read',
  'finance-fund-transfers.read',
  'finance-journals.read',
  'finance-reports.read',
  'finance-reports.export',
  'finance-fee-configs.read',
  'finance-bills.read',
  'finance-payments.read',
  'finance-savings.read',
  'finance-integrations.read',
  'finance-budgets.read',
]

const ROLE_IDENTITIES: Record<ActorRole, Identity> = {
  OPERATOR: {
    userId: ACTOR_IDS.OPERATOR,
    identifier: 'operator',
    sessionId: '55555555-5555-4555-8555-555555555501',
    roles: ['OPERATOR'],
    permissions: ['users.read', 'students.read', 'exam-rooms.manage-all'],
  },
  FINANCE_STAFF: {
    userId: ACTOR_IDS.FINANCE_STAFF,
    identifier: 'tu-keuangan',
    sessionId: '55555555-5555-4555-8555-555555555502',
    roles: ['FINANCE_STAFF'],
    permissions: FINANCE_STAFF_PERMISSIONS,
  },
  TREASURER: {
    userId: ACTOR_IDS.TREASURER,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: TREASURER_PERMISSIONS,
  },
  PRINCIPAL: {
    userId: ACTOR_IDS.PRINCIPAL,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['PRINCIPAL'],
    permissions: PRINCIPAL_PERMISSIONS,
  },
  STUDENT: {
    userId: ACTOR_IDS.STUDENT,
    identifier: 'santri-stage3',
    sessionId: '55555555-5555-4555-8555-555555555505',
    roles: ['STUDENT'],
    permissions: [
      'dashboards.read-own',
      'students.read-own',
      'finance-bills.read-own',
      'finance-savings.read-own',
    ],
  },
  BUDGET_READ_NO_EXPORT: {
    userId: ACTOR_IDS.BUDGET_READ_NO_EXPORT,
    identifier: 'budget-viewer',
    sessionId: '55555555-5555-4555-8555-555555555506',
    roles: ['FINANCE_STAFF'],
    permissions: ['finance-budgets.read'],
  },
}

const AY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const APPLICANT_USER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
const APPLICANT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02'
const PPDB_PAY_VALID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const PPDB_PAY_ZERO = 'cccccccc-cccc-4ccc-8ccc-cccccccccc02'
const PPDB_PAY_PENDING = 'cccccccc-cccc-4ccc-8ccc-cccccccccc03'
const PPDB_APP_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddd01'
const RUN_ORIG = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01'
const RUN_ADJ_UP = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02'
const RUN_ADJ_DOWN = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee03'
const RUN_ADJ_ZERO = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee04'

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

async function assertConnectedE2eDatabase(
  prisma: PrismaService,
): Promise<void> {
  const dbCheck = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database() AS name
  `
  if (!dbCheck[0]?.name.endsWith('_e2e')) {
    throw new Error(
      `Safety check failed: connected database is ${dbCheck[0]?.name ?? 'unknown'}`,
    )
  }
}

describe('Finance Stage 3 End-to-End Verification (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>

  const auditCreate = vi.fn().mockResolvedValue(undefined)
  let admissionFixture: AdmissionPaymentRef[] = []
  let payrollFixture: PayrollRunRef[] = []

  const listAdmissionPaymentsMock = vi.fn(
    (query?: { statuses?: readonly string[]; limit?: number }) => {
      const rows = query?.statuses?.length
        ? admissionFixture.filter((row) => query.statuses?.includes(row.status))
        : admissionFixture
      return Promise.resolve(
        query?.limit !== undefined ? rows.slice(0, query.limit) : rows,
      )
    },
  )

  const listPayrollRunsMock = vi.fn(
    (query?: { status?: string; year?: number }) => {
      const rows = payrollFixture.filter((row) => {
        if (query?.status && row.status !== query.status) return false
        if (query?.year !== undefined && row.year !== query.year) return false
        return true
      })
      return Promise.resolve(rows)
    },
  )

  let cashAccountId: string
  let cashCoaId: string
  let coa4102Id: string
  let coa4109Id: string
  let coa5101Id: string
  let ppdbPackageId: string
  let ppdbFundId: string
  let ppdbRegCatId: string
  let ppdbGedungCatId: string
  let ppdbSeragamCatId: string
  let ppdbBukuCatId: string
  let sppFundId: string
  let sppOutflowCatId: string
  let sppGajiCatId: string
  let sppOtherInflowCatId: string
  let bosFundId: string
  let bosHonorCatId: string
  let tabunganFundId: string

  const todayWib = toWibDate(new Date(), 'Asia/Jakarta')
  const todayStr = formatWibDate(todayWib)
  const currentYear = Number(todayStr.slice(0, 4))
  const planStartStr = `${currentYear}-01-01`
  const planEndStr = `${currentYear}-12-31`

  async function truncateMutableTables(): Promise<void> {
    await assertConnectedE2eDatabase(prisma)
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
    await assertConnectedE2eDatabase(prisma)
    await seedFinance(prisma)
    await truncateMutableTables()

    const [
      kasTunai,
      c4102,
      c4109,
      c5101,
      ppdbPkg,
      ppdbFund,
      sppFund,
      bosFund,
      tabunganFund,
    ] = await Promise.all([
      prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4102' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4109' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '5101' } }),
      prisma.feePackage.findUniqueOrThrow({
        where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
      }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'PPDB' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'BOS' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'TABUNGAN' } }),
    ])

    const [
      ppdbRegCat,
      gedungCat,
      seragamCat,
      bukuCat,
      sppOutCat,
      sppGajiCat,
      sppOtherCat,
      bosHonorCat,
    ] = await Promise.all([
      prisma.transactionCategory.findUniqueOrThrow({
        where: {
          fundId_code: { fundId: ppdbFund.id, code: 'PENDAFTARAN_PPDB' },
        },
      }),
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
      prisma.transactionCategory.findUniqueOrThrow({
        where: {
          fundId_code: { fundId: bosFund.id, code: 'BELANJA_HONOR_BOS' },
        },
      }),
    ])

    cashAccountId = kasTunai.id
    cashCoaId = kasTunai.coaAccountId
    coa4102Id = c4102.id
    coa4109Id = c4109.id
    coa5101Id = c5101.id
    ppdbPackageId = ppdbPkg.id
    ppdbFundId = ppdbFund.id
    ppdbRegCatId = ppdbRegCat.id
    ppdbGedungCatId = gedungCat.id
    ppdbSeragamCatId = seragamCat.id
    ppdbBukuCatId = bukuCat.id
    sppFundId = sppFund.id
    sppOutflowCatId = sppOutCat.id
    sppGajiCatId = sppGajiCat.id
    sppOtherInflowCatId = sppOtherCat.id
    bosFundId = bosFund.id
    bosHonorCatId = bosHonorCat.id
    tabunganFundId = tabunganFund.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = {
      OPERATOR: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OPERATOR, type: 'access' })}`,
      FINANCE_STAFF: `Bearer ${jwt.sign({ sub: ACTOR_IDS.FINANCE_STAFF, type: 'access' })}`,
      TREASURER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TREASURER, type: 'access' })}`,
      PRINCIPAL: `Bearer ${jwt.sign({ sub: ACTOR_IDS.PRINCIPAL, type: 'access' })}`,
      STUDENT: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STUDENT, type: 'access' })}`,
      BUDGET_READ_NO_EXPORT: `Bearer ${jwt.sign({ sub: ACTOR_IDS.BUDGET_READ_NO_EXPORT, type: 'access' })}`,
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
      .overrideProvider(IAdmissionPaymentsPort)
      .useValue({
        listPayments: listAdmissionPaymentsMock,
      })
      .overrideProvider(IPayrollRunsPort)
      .useValue({
        listRuns: listPayrollRunsMock,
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

  beforeEach(async () => {
    auditCreate.mockClear()
    listAdmissionPaymentsMock.mockClear()
    listPayrollRunsMock.mockClear()
    admissionFixture = []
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

  it('enforces full Stage 3 RBAC matrix across /finance-integrations/* and /finance-budgets/* for all 5 roles', async () => {
    const createRes = await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM RBAC Check',
        startDate: planStartStr,
        endDate: planEndStr,
        lines: [
          {
            fundId: sppFundId,
            categoryId: sppOutflowCatId,
            plannedAmount: 500_000,
          },
        ],
      })
      .expect(201)
    const draftId = createRes.body.data.id as string

    await request(server)
      .get('/finance-integrations/admission-payments')
      .expect(401)
    await request(server).get('/finance-budgets').expect(401)

    const readRoutes = [
      '/finance-integrations/admission-payments',
      '/finance-integrations/payroll-runs',
      '/finance-budgets',
      `/finance-budgets/${draftId}`,
      `/finance-budgets/${draftId}/realization`,
      `/finance-budgets/${draftId}/realization/export`,
    ]

    for (const path of readRoutes) {
      for (const role of ['FINANCE_STAFF', 'TREASURER', 'PRINCIPAL'] as const) {
        await request(server)
          .get(path)
          .set('Authorization', tokens[role])
          .expect(200)
      }
      for (const deniedRole of ['STUDENT', 'OPERATOR'] as const) {
        await request(server)
          .get(path)
          .set('Authorization', tokens[deniedRole])
          .expect(403)
      }
    }

    await request(server)
      .get(`/finance-budgets/${draftId}/realization`)
      .set('Authorization', tokens.BUDGET_READ_NO_EXPORT)
      .expect(200)

    await request(server)
      .get(`/finance-budgets/${draftId}/realization/export`)
      .set('Authorization', tokens.BUDGET_READ_NO_EXPORT)
      .expect(403)

    const writeRolesDenied = [
      'FINANCE_STAFF',
      'PRINCIPAL',
      'STUDENT',
      'OPERATOR',
    ] as const

    for (const role of writeRolesDenied) {
      await request(server)
        .post('/finance-integrations/admission-payments/post')
        .set('Authorization', tokens[role])
        .send({
          paymentIds: [PPDB_PAY_VALID],
          cashAccountId,
          transactionDate: todayStr,
        })
        .expect(403)

      await request(server)
        .post('/finance-integrations/payroll-runs/post')
        .set('Authorization', tokens[role])
        .send({
          payrollRunId: RUN_ORIG,
          cashAccountId,
          transactionDate: todayStr,
          allocations: [{ fundId: sppFundId, amount: 100_000 }],
        })
        .expect(403)

      await request(server)
        .post('/finance-budgets')
        .set('Authorization', tokens[role])
        .send({
          academicYearId: AY_ID,
          name: 'Denied Plan',
          startDate: planStartStr,
          endDate: planEndStr,
          lines: [
            {
              fundId: sppFundId,
              categoryId: sppOutflowCatId,
              plannedAmount: 100_000,
            },
          ],
        })
        .expect(403)

      await request(server)
        .patch(`/finance-budgets/${draftId}`)
        .set('Authorization', tokens[role])
        .send({ name: 'Denied Patch' })
        .expect(403)

      await request(server)
        .post(`/finance-budgets/${draftId}/approve`)
        .set('Authorization', tokens[role])
        .expect(403)

      await request(server)
        .post(`/finance-budgets/${draftId}/revise`)
        .set('Authorization', tokens[role])
        .expect(403)
    }
  })

  it('handles PPDB pull workflow: Rp 0 exclusion, 409 idempotency, statusMismatch flag on REJECTED/PENDING without mutating admission, and reverse-then-reimport', async () => {
    admissionFixture = [
      {
        paymentId: PPDB_PAY_VALID,
        applicationId: PPDB_APP_ID,
        registrationNumber: 'PPDB-2026-001',
        applicantName: 'Ahmad Zaki',
        waveName: 'Gelombang 1',
        amount: 250_000,
        status: 'VERIFIED',
        transferDate: `${todayStr}T01:00:00.000Z`,
        verifiedAt: `${todayStr}T02:00:00.000Z`,
        bankAccount: null,
      },
      {
        paymentId: PPDB_PAY_ZERO,
        applicationId: PPDB_APP_ID,
        registrationNumber: 'PPDB-2026-002',
        applicantName: 'Gelombang Beasiswa',
        waveName: 'Beasiswa',
        amount: 0,
        status: 'VERIFIED',
        transferDate: null,
        verifiedAt: `${todayStr}T02:00:00.000Z`,
        bankAccount: null,
      },
      {
        paymentId: PPDB_PAY_PENDING,
        applicationId: PPDB_APP_ID,
        registrationNumber: 'PPDB-2026-003',
        applicantName: 'Menunggu Verifikasi',
        waveName: 'Gelombang 1',
        amount: 250_000,
        status: 'PENDING',
        transferDate: null,
        verifiedAt: null,
        bankAccount: null,
      },
    ]

    const initialQueue = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    expect(initialQueue.body.data).toHaveLength(1)
    expect(initialQueue.body.data[0]).toMatchObject({
      paymentId: PPDB_PAY_VALID,
      amount: 250_000,
      status: 'VERIFIED',
      importedJournalId: null,
      importedEntryNumber: null,
      statusMismatch: false,
    })

    const zeroPost = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        paymentIds: [PPDB_PAY_ZERO],
        cashAccountId,
        transactionDate: todayStr,
      })
      .expect(400)
    expect(zeroPost.body.code).toBe('INVALID_ADMISSION_PAYMENT')

    const pendingPost = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        paymentIds: [PPDB_PAY_PENDING],
        cashAccountId,
        transactionDate: todayStr,
      })
      .expect(400)
    expect(pendingPost.body.code).toBe('INVALID_ADMISSION_PAYMENT')

    const postPayload = {
      paymentIds: [PPDB_PAY_VALID],
      cashAccountId,
      transactionDate: todayStr,
    }
    const [resA, resB] = await Promise.all([
      request(server)
        .post('/finance-integrations/admission-payments/post')
        .set('Authorization', tokens.TREASURER)
        .send(postPayload),
      request(server)
        .post('/finance-integrations/admission-payments/post')
        .set('Authorization', tokens.TREASURER)
        .send(postPayload),
    ])

    expect([resA.status, resB.status].sort((a, b) => a - b)).toEqual([201, 409])
    const winner = resA.status === 201 ? resA : resB
    const loser = resA.status === 409 ? resA : resB
    expect(loser.body.code).toBe('ALREADY_IMPORTED')
    expect(winner.body.data.importedCount).toBe(1)
    expect(winner.body.data.totalAmount).toBe(250_000)

    const journal = winner.body.data.entries[0] as {
      id: string
      entryNumber: string
      sourceType: string
      sourceRef: string
      lines: {
        accountId: string
        fundId: string | null
        categoryId: string | null
        debit: number
        credit: number
      }[]
    }
    expect(journal.sourceType).toBe('ADMISSION_IMPORT')
    expect(journal.entryNumber).toMatch(/^KM-\d{6}-/)
    expect(journal.sourceRef).toBe(`ADMISSION_PAYMENT:${PPDB_PAY_VALID}`)
    expect(journal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: ppdbFundId,
          debit: 250_000,
          credit: 0,
        }),
        expect.objectContaining({
          accountId: coa4102Id,
          fundId: ppdbFundId,
          categoryId: ppdbRegCatId,
          debit: 0,
          credit: 250_000,
        }),
      ]),
    )

    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-integrations.post',
        resource: 'finance-integrations',
        metadata: expect.objectContaining({
          type: 'ADMISSION_IMPORT',
          paymentIds: [PPDB_PAY_VALID],
          importedCount: 1,
          totalAmount: 250_000,
        }),
      }),
    )

    const duplicateSequential = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send(postPayload)
      .expect(409)
    expect(duplicateSequential.body.code).toBe('ALREADY_IMPORTED')

    admissionFixture[0] = { ...admissionFixture[0], status: 'REJECTED' }
    const mismatchRejected = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(mismatchRejected.body.data).toHaveLength(1)
    expect(mismatchRejected.body.data[0]).toMatchObject({
      paymentId: PPDB_PAY_VALID,
      status: 'REJECTED',
      importedJournalId: journal.id,
      importedEntryNumber: journal.entryNumber,
      statusMismatch: true,
    })

    admissionFixture[0] = { ...admissionFixture[0], status: 'PENDING' }
    const mismatchPending = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(mismatchPending.body.data).toHaveLength(1)
    expect(mismatchPending.body.data[0]).toMatchObject({
      paymentId: PPDB_PAY_VALID,
      status: 'PENDING',
      importedJournalId: journal.id,
      statusMismatch: true,
    })

    expect(admissionFixture[0].status).toBe('PENDING')

    await request(server)
      .post(`/finance-journals/${journal.id}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Pembayaran dibatalkan di modul admission' })
      .expect(200)

    const queueAfterReverse = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(queueAfterReverse.body.data).toHaveLength(0)

    admissionFixture[0] = { ...admissionFixture[0], status: 'VERIFIED' }
    const reimportRes = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send(postPayload)
      .expect(201)
    expect(reimportRes.body.data.entries[0].id).not.toBe(journal.id)
    expect(reimportRes.body.data.entries[0].entryNumber).not.toBe(
      journal.entryNumber,
    )
  })

  it('handles delta-safe payroll pull: ORIGINAL sequence 1, ADJUSTMENT sequence 1 delta & multi-fund split without double-counting, superseded block, negative delta 5101 & 4109 recovery, and zero-delta rejection', async () => {
    await request(server)
      .post('/finance-journals/opening-balance')
      .set('Authorization', tokens.TREASURER)
      .send({
        entryDate: todayStr,
        description: 'Saldo awal kas payroll Stage 3',
        lines: [
          { accountId: cashCoaId, fundId: sppFundId, debit: 148_000_000 },
          { accountId: cashCoaId, fundId: bosFundId, debit: 1_000_000 },
        ],
      })
      .expect(201)

    payrollFixture = [
      {
        id: RUN_ORIG,
        year: currentYear,
        month: 11,
        kind: 'ORIGINAL',
        sequence: 1,
        status: 'APPROVED',
        note: 'Gaji November',
        approvedAt: `${currentYear}-11-28T02:00:00.000Z`,
        createdAt: `${currentYear}-11-27T02:00:00.000Z`,
        totals: {
          employeeCount: 40,
          gross: '150000000',
          deductions: '3000000',
          net: '147000000',
        },
      },
    ]

    const postOrig = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ORIG,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 147_000_000 }],
      })
      .expect(201)
    expect(postOrig.body.data.deltaNet).toBe(147_000_000)
    expect(postOrig.body.data.postedNetAfter).toBe(147_000_000)
    expect(postOrig.body.data.journal.entryNumber).toMatch(/^KK-\d{6}-/)

    payrollFixture.push({
      id: RUN_ADJ_UP,
      year: currentYear,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 1,
      status: 'APPROVED',
      note: 'Revisi naik tunjangan',
      approvedAt: `${currentYear}-11-29T02:00:00.000Z`,
      createdAt: `${currentYear}-11-29T01:00:00.000Z`,
      totals: {
        employeeCount: 40,
        gross: '150500000',
        deductions: '3000000',
        net: '147500000',
      },
    })

    const queueWithAdj = await request(server)
      .get(`/finance-integrations/payroll-runs?year=${currentYear}`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(queueWithAdj.body.data).toHaveLength(2)
    expect(queueWithAdj.body.data[0]).toMatchObject({
      id: RUN_ADJ_UP,
      kind: 'ADJUSTMENT',
      sequence: 1,
      superseded: false,
      postedNet: 147_000_000,
      deltaNet: 500_000,
      importedJournalId: null,
    })
    expect(queueWithAdj.body.data[1]).toMatchObject({
      id: RUN_ORIG,
      kind: 'ORIGINAL',
      sequence: 1,
      superseded: true,
      postedNet: 147_000_000,
      deltaNet: 0,
      importedJournalId: postOrig.body.data.journal.id,
    })

    const supersededErr = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ORIG,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 147_000_000 }],
      })
      .expect(409)
    expect(supersededErr.body.code).toBe('SUPERSEDED_PAYROLL_RUN')

    const allocMismatchErr = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ADJ_UP,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [
          { fundId: sppFundId, amount: 300_000 },
          { fundId: bosFundId, amount: 150_000 },
        ],
      })
      .expect(400)
    expect(allocMismatchErr.body.code).toBe('INVALID_PAYROLL_ALLOCATION')

    const savingsErr = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ADJ_UP,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: tabunganFundId, amount: 500_000 }],
      })
      .expect(409)
    expect(savingsErr.body.code).toBe('SAVINGS_TRANSFER_FORBIDDEN')

    const adjSplitPayload = {
      payrollRunId: RUN_ADJ_UP,
      cashAccountId,
      transactionDate: todayStr,
      allocations: [
        { fundId: sppFundId, amount: 300_000 },
        { fundId: bosFundId, amount: 200_000 },
      ],
    }
    const [adjA, adjB] = await Promise.all([
      request(server)
        .post('/finance-integrations/payroll-runs/post')
        .set('Authorization', tokens.TREASURER)
        .send(adjSplitPayload),
      request(server)
        .post('/finance-integrations/payroll-runs/post')
        .set('Authorization', tokens.TREASURER)
        .send(adjSplitPayload),
    ])

    expect([adjA.status, adjB.status].sort((a, b) => a - b)).toEqual([201, 409])
    const adjWinner = adjA.status === 201 ? adjA : adjB
    const adjLoser = adjA.status === 409 ? adjA : adjB
    expect(adjLoser.body.code).toBe('ALREADY_IMPORTED')
    expect(adjWinner.body.data.deltaNet).toBe(500_000)
    expect(adjWinner.body.data.postedNetAfter).toBe(147_500_000)
    expect(adjWinner.body.data.journal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: coa5101Id,
          fundId: sppFundId,
          categoryId: sppGajiCatId,
          debit: 300_000,
          credit: 0,
        }),
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: sppFundId,
          debit: 0,
          credit: 300_000,
        }),
        expect.objectContaining({
          accountId: coa5101Id,
          fundId: bosFundId,
          categoryId: bosHonorCatId,
          debit: 200_000,
          credit: 0,
        }),
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: bosFundId,
          debit: 0,
          credit: 200_000,
        }),
      ]),
    )

    const gl5101AfterAdjUp = await prisma.$queryRaw<{ net_debit: string }[]>`
      SELECT COALESCE(SUM(jl.debit - jl.credit), 0)::text AS net_debit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      WHERE jl.account_id = ${coa5101Id}::uuid
        AND je.status IN ('POSTED', 'REVERSED')
    `
    expect(Number(gl5101AfterAdjUp[0]?.net_debit ?? '0')).toBe(147_500_000)

    payrollFixture.push({
      id: RUN_ADJ_DOWN,
      year: currentYear,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 2,
      status: 'APPROVED',
      note: 'Koreksi turun gaji',
      approvedAt: `${currentYear}-11-30T02:00:00.000Z`,
      createdAt: `${currentYear}-11-30T01:00:00.000Z`,
      totals: {
        employeeCount: 40,
        gross: '150300000',
        deductions: '3000000',
        net: '147300000',
      },
    })

    const downDefault5101 = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ADJ_DOWN,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
      })
      .expect(201)

    expect(downDefault5101.body.data.deltaNet).toBe(-200_000)
    expect(downDefault5101.body.data.postedNetAfter).toBe(147_300_000)
    expect(downDefault5101.body.data.journal.entryNumber).toMatch(/^KM-\d{6}-/)
    expect(downDefault5101.body.data.journal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: sppFundId,
          debit: 200_000,
          credit: 0,
        }),
        expect.objectContaining({
          accountId: coa5101Id,
          fundId: sppFundId,
          categoryId: sppGajiCatId,
          debit: 0,
          credit: 200_000,
        }),
      ]),
    )

    const gl5101AfterDown5101 = await prisma.$queryRaw<{ net_debit: string }[]>`
      SELECT COALESCE(SUM(jl.debit - jl.credit), 0)::text AS net_debit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      WHERE jl.account_id = ${coa5101Id}::uuid
        AND je.status IN ('POSTED', 'REVERSED')
    `
    expect(Number(gl5101AfterDown5101[0]?.net_debit ?? '0')).toBe(147_300_000)

    await request(server)
      .post(`/finance-journals/${downDefault5101.body.data.journal.id}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Ubah akun pemulihan ke pendapatan lain-lain 4109' })
      .expect(200)

    const downRecovery4109 = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ADJ_DOWN,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
        recoveryAccountCode: '4109',
      })
      .expect(201)

    expect(downRecovery4109.body.data.deltaNet).toBe(-200_000)
    expect(downRecovery4109.body.data.postedNetAfter).toBe(147_300_000)
    expect(downRecovery4109.body.data.journal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: sppFundId,
          debit: 200_000,
          credit: 0,
        }),
        expect.objectContaining({
          accountId: coa4109Id,
          fundId: sppFundId,
          categoryId: sppOtherInflowCatId,
          debit: 0,
          credit: 200_000,
        }),
      ]),
    )

    payrollFixture.push({
      id: RUN_ADJ_ZERO,
      year: currentYear,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 3,
      status: 'APPROVED',
      note: 'Revisi tanpa perubahan nominal bersih',
      approvedAt: `${currentYear}-11-30T05:00:00.000Z`,
      createdAt: `${currentYear}-11-30T04:00:00.000Z`,
      totals: {
        employeeCount: 40,
        gross: '150300000',
        deductions: '3000000',
        net: '147300000',
      },
    })

    const queueZero = await request(server)
      .get(`/finance-integrations/payroll-runs?year=${currentYear}`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(queueZero.body.data[0]).toMatchObject({
      id: RUN_ADJ_ZERO,
      superseded: false,
      postedNet: 147_300_000,
      deltaNet: 0,
      importedJournalId: null,
    })

    const zeroDeltaRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_ADJ_ZERO,
        cashAccountId,
        transactionDate: todayStr,
        allocations: [{ fundId: sppFundId, amount: 100_000 }],
      })
      .expect(400)
    expect(zeroDeltaRes.body.code).toBe('INVALID_PAYROLL_ALLOCATION')

    const bsRes = await request(server)
      .get(`/finance-reports/balance-sheet?asOfDate=${todayStr}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(bsRes.body.data.isBalanced).toBe(true)
  })

  it('handles RAPBM v1->v2 atomic superseding, cash-basis INFLOW realization (0 on bill vs 20% on 300k payment + ADMISSION_IMPORT), over-budget 409->confirmOverBudget->AuditLog, and XLSX letterhead export', async () => {
    const v1Create = await request(server)
      .post('/finance-budgets')
      .set('Authorization', tokens.TREASURER)
      .send({
        academicYearId: AY_ID,
        name: 'RAPBM Awal',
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
            plannedAmount: 150_000,
          },
        ],
      })
      .expect(201)

    const v1Id = v1Create.body.data.id as string
    expect(v1Create.body.data.version).toBe(1)
    expect(v1Create.body.data.status).toBe('DRAFT')

    await request(server)
      .patch(`/finance-budgets/${v1Id}`)
      .set('Authorization', tokens.TREASURER)
      .send({
        name: 'RAPBM 2026/2027',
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
      .expect(200)

    const v1Approved = await request(server)
      .post(`/finance-budgets/${v1Id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(v1Approved.body.data.status).toBe('APPROVED')

    const v2Revise = await request(server)
      .post(`/finance-budgets/${v1Id}/revise`)
      .set('Authorization', tokens.TREASURER)
      .expect(201)
    const v2Id = v2Revise.body.data.id as string
    expect(v2Revise.body.data.version).toBe(2)
    expect(v2Revise.body.data.status).toBe('DRAFT')

    const v2Approved = await request(server)
      .post(`/finance-budgets/${v2Id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(v2Approved.body.data.status).toBe('APPROVED')

    const v1Reloaded = await request(server)
      .get(`/finance-budgets/${v1Id}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(v1Reloaded.body.data.status).toBe('SUPERSEDED')

    const approvedPlans = await prisma.budgetPlan.findMany({
      where: { academicYearId: AY_ID, status: 'APPROVED' },
    })
    expect(approvedPlans).toHaveLength(1)
    expect(approvedPlans[0].id).toBe(v2Id)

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

    const realAfterAccrual = await request(server)
      .get(`/finance-budgets/${v2Id}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realAfterAccrual.body.data.totals.plannedInflow).toBe(1_500_000)
    expect(realAfterAccrual.body.data.totals.realizedInflow).toBe(0)
    expect(realAfterAccrual.body.data.totals.inflowRealizationPercent).toBe(0)

    const gedungItem = (
      billRes.body.data.items as { id: string; categoryId: string }[]
    ).find((item) => item.categoryId === ppdbGedungCatId)!

    await request(server)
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

    const realAfterPayment = await request(server)
      .get(`/finance-budgets/${v2Id}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realAfterPayment.body.data.totals.plannedInflow).toBe(1_500_000)
    expect(realAfterPayment.body.data.totals.realizedInflow).toBe(300_000)
    expect(realAfterPayment.body.data.totals.inflowRealizationPercent).toBe(20)

    admissionFixture = [
      {
        paymentId: PPDB_PAY_VALID,
        applicationId: PPDB_APP_ID,
        registrationNumber: 'PPDB-2026-999',
        applicantName: 'Pendaftar Cash Realization',
        waveName: 'Gelombang 1',
        amount: 200_000,
        status: 'VERIFIED',
        transferDate: `${todayStr}T01:00:00.000Z`,
        verifiedAt: `${todayStr}T02:00:00.000Z`,
        bankAccount: null,
      },
    ]

    await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        paymentIds: [PPDB_PAY_VALID],
        cashAccountId,
        transactionDate: todayStr,
      })
      .expect(201)

    const realAfterAdmissionPull = await request(server)
      .get(`/finance-budgets/${v2Id}/realization`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(realAfterAdmissionPull.body.data.totals.unbudgetedInflow).toBe(
      200_000,
    )
    expect(realAfterAdmissionPull.body.data.totals.totalInflowRealized).toBe(
      500_000,
    )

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
        description: 'Dana SPP awal',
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
        description: 'Listrik bulanan',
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
    expect(blockedApprove.body.message).toContain('planned: 200000')
    expect(blockedApprove.body.message).toContain('realized: 150000')
    expect(blockedApprove.body.message).toContain('projected: 250000')
    expect(blockedApprove.body.message).toContain('overage: 50000')

    auditCreate.mockClear()
    const confirmedApprove = await request(server)
      .post(`/finance-transactions/${pendingOverRes.body.data.id}/approve`)
      .set('Authorization', tokens.TREASURER)
      .send({ confirmOverBudget: true })
      .expect(200)
    expect(confirmedApprove.body.data.status).toBe('APPROVED')
    expect(confirmedApprove.body.data.budgetWarningConfirmed).toBe(true)

    const dbOverTx = await prisma.cashTransaction.findUniqueOrThrow({
      where: { id: pendingOverRes.body.data.id },
    })
    expect(dbOverTx.budgetWarningConfirmed).toBe(true)

    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        resource: 'finance-transactions',
        resourceId: pendingOverRes.body.data.id,
        metadata: expect.objectContaining({
          budgetWarningConfirmed: true,
          budgetPlanId: v2Id,
          plannedAmount: 200_000,
          realizedBefore: 150_000,
          projectedAmount: 250_000,
          overageAmount: 50_000,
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
    expect(blockedImmediate.body.message).toContain('overage: 100000')

    auditCreate.mockClear()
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
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        resourceId: confirmedImmediate.body.data.id,
        metadata: expect.objectContaining({
          budgetWarningConfirmed: true,
          budgetPlanId: v2Id,
          overageAmount: 100_000,
        }),
      }),
    )

    const dashRes = await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(dashRes.body.data.activeBudgetAbsorptionPercent).toBe(150)
    expect(dashRes.body.data.overBudgetCategoriesCount).toBe(1)

    for (const exportRole of [
      'FINANCE_STAFF',
      'TREASURER',
      'PRINCIPAL',
    ] as const) {
      const exportRes = await request(server)
        .get(`/finance-budgets/${v2Id}/realization/export`)
        .set('Authorization', tokens[exportRole])
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = []
          res.on('data', (chunk: Buffer) => chunks.push(chunk))
          res.on('end', () => callback(null, Buffer.concat(chunks)))
        })
        .expect(200)
      expect(exportRes.headers['x-content-type-options']).toBe('nosniff')
      expect(exportRes.headers['cache-control']).toBe('no-store')
      expect(exportRes.headers['content-disposition']).toContain('attachment')
      const buf = exportRes.body as Buffer
      expect(buf.subarray(0, 2).toString('utf8')).toBe('PK')

      const wb = new ExcelJS.Workbook()
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer)
      const sheet = wb.worksheets[0]
      expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
      expect(sheet.getCell(2, 1).text).toContain('20277777')
      expect(sheet.getCell(2, 1).text).toContain('121232050001')
      expect(sheet.getCell(3, 1).text).toContain('REALISASI ANGGARAN')
      expect(sheet.getCell(4, 1).text).toContain('Versi 2 - APPROVED')
      expect(sheet.getRow(6).values).toEqual([
        undefined,
        'Pos / Dana',
        'Kode Kategori',
        'Nama Kategori',
        'Arah',
        'Pagu / Target (Rp)',
        'Realisasi (Rp)',
        'Sisa / Selisih (Rp)',
        'Serapan (%)',
      ])
    }

    const bsRes = await request(server)
      .get(`/finance-reports/balance-sheet?asOfDate=${todayStr}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(bsRes.body.data.isBalanced).toBe(true)
  })
})
