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
import {
  type AdmissionPaymentRef,
  IAdmissionPaymentsPort,
} from '../src/platform/admission-payments/admission-payments.port.js'
import {
  IPayrollRunsPort,
  type PayrollRunRef,
} from '../src/platform/payroll-runs/payroll-runs.port.js'

const ACTOR_IDS = {
  OPERATOR: '11111111-1111-4111-8111-111111111101',
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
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
    permissions: ['finance-integrations.read', 'finance-journals.read'],
  },
  TREASURER: {
    userId: ACTOR_IDS.TREASURER,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: [
      'finance-integrations.read',
      'finance-integrations.post',
      'finance-journals.read',
      'finance-journals.manage',
    ],
  },
  PRINCIPAL: {
    userId: ACTOR_IDS.PRINCIPAL,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['PRINCIPAL'],
    permissions: ['finance-integrations.read', 'finance-journals.read'],
  },
}

const PPDB_PAY_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const PPDB_PAY_ZERO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02'
const PPDB_PAY_PENDING = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03'
const PPDB_APP_1 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
const RUN_NOV_ORIG = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const RUN_NOV_ADJ_UP = 'cccccccc-cccc-4ccc-8ccc-cccccccccc02'
const RUN_NOV_ADJ_DOWN = 'cccccccc-cccc-4ccc-8ccc-cccccccccc03'
const RUN_NOV_ADJ_ZERO = 'cccccccc-cccc-4ccc-8ccc-cccccccccc04'
const RUN_DEC_ORIG = 'cccccccc-cccc-4ccc-8ccc-cccccccccc05'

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

describe('Finance Stage 3 Integrations — PPDB & Delta-Safe Payroll (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>
  const auditCreate = vi.fn().mockResolvedValue(undefined)

  let admissionFixture: AdmissionPaymentRef[] = []
  let payrollFixture: PayrollRunRef[] = []

  let cashAccountId: string
  let cashCoaId: string
  let coa4102Id: string
  let coa5101Id: string
  let ppdbFundId: string
  let ppdbCategoryId: string
  let sppFundId: string
  let sppGajiCategoryId: string
  let bosFundId: string
  let bosHonorCategoryId: string
  let tabunganFundId: string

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

    const [kasTunai, c4102, c5101, ppdbFund, sppFund, bosFund, tabunganFund] =
      await Promise.all([
        prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
        prisma.account.findUniqueOrThrow({ where: { code: '4102' } }),
        prisma.account.findUniqueOrThrow({ where: { code: '5101' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'PPDB' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'BOS' } }),
        prisma.fund.findUniqueOrThrow({ where: { code: 'TABUNGAN' } }),
      ])

    const [ppdbCat, sppGajiCat, bosHonorCat] = await Promise.all([
      prisma.transactionCategory.findUniqueOrThrow({
        where: {
          fundId_code: { fundId: ppdbFund.id, code: 'PENDAFTARAN_PPDB' },
        },
      }),
      prisma.transactionCategory.findUniqueOrThrow({
        where: {
          fundId_code: { fundId: sppFund.id, code: 'GAJI_HONOR_PEGAWAI' },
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
    coa5101Id = c5101.id
    ppdbFundId = ppdbFund.id
    ppdbCategoryId = ppdbCat.id
    sppFundId = sppFund.id
    sppGajiCategoryId = sppGajiCat.id
    bosFundId = bosFund.id
    bosHonorCategoryId = bosHonorCat.id
    tabunganFundId = tabunganFund.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = {
      OPERATOR: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OPERATOR, type: 'access' })}`,
      FINANCE_STAFF: `Bearer ${jwt.sign({ sub: ACTOR_IDS.FINANCE_STAFF, type: 'access' })}`,
      TREASURER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TREASURER, type: 'access' })}`,
      PRINCIPAL: `Bearer ${jwt.sign({ sub: ACTOR_IDS.PRINCIPAL, type: 'access' })}`,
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
      .overrideProvider(IAdmissionPaymentsPort)
      .useValue({
        listPayments: vi.fn((query?: { statuses?: readonly string[] }) => {
          const rows = query?.statuses?.length
            ? admissionFixture.filter((row) =>
                query.statuses?.includes(row.status),
              )
            : admissionFixture
          return Promise.resolve(rows)
        }),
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
    admissionFixture = []
    payrollFixture = []
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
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
  })

  afterAll(async () => {
    if (app) {
      await app.close()
    }
    if (prisma) {
      await prisma.$disconnect()
    }
  })

  it('enforces RBAC on /finance-integrations routes', async () => {
    await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/finance-integrations/payroll-runs')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    await request(server)
      .get('/finance-integrations/payroll-runs')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        paymentIds: [PPDB_PAY_1],
        cashAccountId,
        transactionDate: '2026-12-04',
      })
      .expect(403)

    await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        payrollRunId: RUN_NOV_ORIG,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 100_000 }],
      })
      .expect(403)
  })

  it('handles PPDB pull idempotency, zero-fee exclusion, reverse-then-reimport, and upstream statusMismatch flag', async () => {
    admissionFixture = [
      {
        paymentId: PPDB_PAY_1,
        applicationId: PPDB_APP_1,
        registrationNumber: 'PPDB-2026-001',
        applicantName: 'Ahmad Zaki',
        waveName: 'Gelombang 1',
        amount: 250_000,
        status: 'VERIFIED',
        transferDate: '2026-12-01T00:00:00.000Z',
        verifiedAt: '2026-12-02T09:00:00.000Z',
        bankAccount: null,
      },
      {
        paymentId: PPDB_PAY_ZERO,
        applicationId: PPDB_APP_1,
        registrationNumber: 'PPDB-2026-002',
        applicantName: 'Gelombang Gratis',
        waveName: 'Gelombang Beasiswa',
        amount: 0,
        status: 'VERIFIED',
        transferDate: null,
        verifiedAt: '2026-12-02T09:00:00.000Z',
        bankAccount: null,
      },
      {
        paymentId: PPDB_PAY_PENDING,
        applicationId: PPDB_APP_1,
        registrationNumber: 'PPDB-2026-003',
        applicantName: 'Belum Verifikasi',
        waveName: 'Gelombang 1',
        amount: 250_000,
        status: 'PENDING',
        transferDate: null,
        verifiedAt: null,
        bankAccount: null,
      },
    ]

    const queueRes = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    expect(queueRes.body.data).toHaveLength(1)
    expect(queueRes.body.data[0]).toMatchObject({
      paymentId: PPDB_PAY_1,
      importedJournalId: null,
      statusMismatch: false,
    })

    const zeroPostRes = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        paymentIds: [PPDB_PAY_ZERO],
        cashAccountId,
        transactionDate: '2026-12-04',
      })
      .expect(400)
    expect(zeroPostRes.body.code).toBe('INVALID_ADMISSION_PAYMENT')

    const pendingPostRes = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        paymentIds: [PPDB_PAY_PENDING],
        cashAccountId,
        transactionDate: '2026-12-04',
      })
      .expect(400)
    expect(pendingPostRes.body.code).toBe('INVALID_ADMISSION_PAYMENT')

    const payload = {
      paymentIds: [PPDB_PAY_1],
      cashAccountId,
      transactionDate: '2026-12-04',
    }
    const [resA, resB] = await Promise.all([
      request(server)
        .post('/finance-integrations/admission-payments/post')
        .set('Authorization', tokens.TREASURER)
        .send(payload),
      request(server)
        .post('/finance-integrations/admission-payments/post')
        .set('Authorization', tokens.TREASURER)
        .send(payload),
    ])

    const statuses = [resA.status, resB.status].sort((a, b) => a - b)
    expect(statuses).toEqual([201, 409])

    const winner = resA.status === 201 ? resA : resB
    const loser = resA.status === 409 ? resA : resB
    expect(loser.body.code).toBe('ALREADY_IMPORTED')
    expect(winner.body.data.importedCount).toBe(1)
    expect(winner.body.data.totalAmount).toBe(250_000)

    const importedJournal = winner.body.data.entries[0] as {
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
    expect(importedJournal.sourceType).toBe('ADMISSION_IMPORT')
    expect(importedJournal.entryNumber).toMatch(/^KM-202612-/)
    expect(importedJournal.sourceRef).toBe(`ADMISSION_PAYMENT:${PPDB_PAY_1}`)
    expect(importedJournal.lines).toEqual(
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
          categoryId: ppdbCategoryId,
          debit: 0,
          credit: 250_000,
        }),
      ]),
    )

    admissionFixture[0] = { ...admissionFixture[0], status: 'REJECTED' }
    const mismatchRes = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(mismatchRes.body.data).toHaveLength(1)
    expect(mismatchRes.body.data[0]).toMatchObject({
      paymentId: PPDB_PAY_1,
      status: 'REJECTED',
      importedJournalId: importedJournal.id,
      importedEntryNumber: importedJournal.entryNumber,
      statusMismatch: true,
    })

    await request(server)
      .post(`/finance-journals/${importedJournal.id}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Pembayaran PPDB dibatalkan di admission' })
      .expect(200)

    const afterReverseMismatch = await request(server)
      .get('/finance-integrations/admission-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(afterReverseMismatch.body.data).toHaveLength(0)

    admissionFixture[0] = { ...admissionFixture[0], status: 'VERIFIED' }
    const reimportRes = await request(server)
      .post('/finance-integrations/admission-payments/post')
      .set('Authorization', tokens.TREASURER)
      .send(payload)
      .expect(201)
    expect(reimportRes.body.data.entries[0].id).not.toBe(importedJournal.id)
  })

  it('handles payroll ORIGINAL + ADJUSTMENT positive/negative/zero delta, superseded blocking, multi-fund split, and balance checks', async () => {
    await request(server)
      .post('/finance-journals/opening-balance')
      .set('Authorization', tokens.TREASURER)
      .send({
        entryDate: '2026-12-01',
        description: 'Saldo awal payroll E2E',
        lines: [
          { accountId: cashCoaId, fundId: sppFundId, debit: 147_300_000 },
          { accountId: cashCoaId, fundId: bosFundId, debit: 500_000 },
        ],
      })
      .expect(201)

    payrollFixture = [
      {
        id: RUN_NOV_ORIG,
        year: 2026,
        month: 11,
        kind: 'ORIGINAL',
        sequence: 1,
        status: 'APPROVED',
        note: 'Gaji November',
        approvedAt: '2026-11-28T08:00:00.000Z',
        createdAt: '2026-11-27T08:00:00.000Z',
        totals: {
          employeeCount: 40,
          gross: '150000000',
          deductions: '3000000',
          net: '147000000',
        },
      },
    ]

    const postOrigRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ORIG,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 147_000_000 }],
      })
      .expect(201)
    expect(postOrigRes.body.data.deltaNet).toBe(147_000_000)

    payrollFixture.push({
      id: RUN_NOV_ADJ_UP,
      year: 2026,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 1,
      status: 'APPROVED',
      note: 'Tambahan tunjangan',
      approvedAt: '2026-11-29T09:00:00.000Z',
      createdAt: '2026-11-29T08:00:00.000Z',
      totals: {
        employeeCount: 40,
        gross: '150500000',
        deductions: '3000000',
        net: '147500000',
      },
    })

    const runsListRes = await request(server)
      .get('/finance-integrations/payroll-runs?year=2026')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(runsListRes.body.data).toHaveLength(2)
    expect(runsListRes.body.data[0]).toMatchObject({
      id: RUN_NOV_ADJ_UP,
      superseded: false,
      postedNet: 147_000_000,
      deltaNet: 500_000,
      importedJournalId: null,
    })
    expect(runsListRes.body.data[1]).toMatchObject({
      id: RUN_NOV_ORIG,
      superseded: true,
      postedNet: 147_000_000,
      deltaNet: 0,
      importedJournalId: postOrigRes.body.data.journal.id,
    })

    const supersededRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ORIG,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 147_000_000 }],
      })
      .expect(409)
    expect(supersededRes.body.code).toBe('SUPERSEDED_PAYROLL_RUN')

    const savingsRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_UP,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: tabunganFundId, amount: 500_000 }],
      })
      .expect(409)
    expect(savingsRes.body.code).toBe('SAVINGS_TRANSFER_FORBIDDEN')

    const mismatchAllocRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_UP,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 499_999 }],
      })
      .expect(400)
    expect(mismatchAllocRes.body.code).toBe('INVALID_PAYROLL_ALLOCATION')

    const adjSplitPayload = {
      payrollRunId: RUN_NOV_ADJ_UP,
      cashAccountId,
      transactionDate: '2026-12-04',
      allocations: [
        { fundId: sppFundId, amount: 300_000 },
        { fundId: bosFundId, amount: 200_000 },
      ],
    }
    const [adjResA, adjResB] = await Promise.all([
      request(server)
        .post('/finance-integrations/payroll-runs/post')
        .set('Authorization', tokens.TREASURER)
        .send(adjSplitPayload),
      request(server)
        .post('/finance-integrations/payroll-runs/post')
        .set('Authorization', tokens.TREASURER)
        .send(adjSplitPayload),
    ])

    expect([adjResA.status, adjResB.status].sort((a, b) => a - b)).toEqual([
      201, 409,
    ])
    const adjWinner = adjResA.status === 201 ? adjResA : adjResB
    const adjLoser = adjResA.status === 409 ? adjResA : adjResB
    expect(adjLoser.body.code).toBe('ALREADY_IMPORTED')
    expect(adjWinner.body.data.deltaNet).toBe(500_000)
    expect(adjWinner.body.data.postedNetAfter).toBe(147_500_000)
    expect(adjWinner.body.data.journal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: coa5101Id,
          fundId: sppFundId,
          categoryId: sppGajiCategoryId,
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
          categoryId: bosHonorCategoryId,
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

    payrollFixture.push({
      id: RUN_NOV_ADJ_DOWN,
      year: 2026,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 2,
      status: 'APPROVED',
      note: 'Koreksi turun potongan',
      approvedAt: '2026-11-30T09:00:00.000Z',
      createdAt: '2026-11-30T08:00:00.000Z',
      totals: {
        employeeCount: 40,
        gross: '150300000',
        deductions: '3000000',
        net: '147300000',
      },
    })

    const downRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_DOWN,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
      })
      .expect(201)

    expect(downRes.body.data.deltaNet).toBe(-200_000)
    expect(downRes.body.data.postedNetAfter).toBe(147_300_000)
    expect(downRes.body.data.journal.entryNumber).toMatch(/^KM-202612-/)
    expect(downRes.body.data.journal.lines).toEqual(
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
          categoryId: sppGajiCategoryId,
          debit: 0,
          credit: 200_000,
        }),
      ]),
    )

    await request(server)
      .post(`/finance-journals/${downRes.body.data.journal.id}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Koreksi akun pemulihan gaji' })
      .expect(200)

    const queueAfterReverseRes = await request(server)
      .get('/finance-integrations/payroll-runs?year=2026')
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)
    expect(queueAfterReverseRes.body.data[0]).toMatchObject({
      id: RUN_NOV_ADJ_DOWN,
      superseded: false,
      postedNet: 147_500_000,
      deltaNet: -200_000,
      importedJournalId: null,
      importedEntryNumber: null,
    })

    const badRecoveryAccountRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_DOWN,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
        recoveryAccountCode: '1101',
      })
      .expect(400)
    expect(badRecoveryAccountRes.body.code).toBe('INVALID_PAYROLL_ALLOCATION')

    const repostRecovery4109Res = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_DOWN,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 200_000 }],
        recoveryAccountCode: '4109',
      })
      .expect(201)
    expect(repostRecovery4109Res.body.data.deltaNet).toBe(-200_000)
    expect(repostRecovery4109Res.body.data.postedNetAfter).toBe(147_300_000)

    payrollFixture.push({
      id: RUN_NOV_ADJ_ZERO,
      year: 2026,
      month: 11,
      kind: 'ADJUSTMENT',
      sequence: 3,
      status: 'APPROVED',
      note: 'Revisi tanpa perubahan nominal bersih',
      approvedAt: '2026-11-30T11:00:00.000Z',
      createdAt: '2026-11-30T10:00:00.000Z',
      totals: {
        employeeCount: 40,
        gross: '150300000',
        deductions: '3000000',
        net: '147300000',
      },
    })

    const zeroDeltaPost = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_NOV_ADJ_ZERO,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: sppFundId, amount: 100_000 }],
      })
      .expect(400)
    expect(zeroDeltaPost.body.code).toBe('INVALID_PAYROLL_ALLOCATION')

    payrollFixture.push({
      id: RUN_DEC_ORIG,
      year: 2026,
      month: 12,
      kind: 'ORIGINAL',
      sequence: 1,
      status: 'APPROVED',
      note: 'Gaji Desember',
      approvedAt: '2026-12-04T08:00:00.000Z',
      createdAt: '2026-12-04T07:00:00.000Z',
      totals: {
        employeeCount: 40,
        gross: '10000000',
        deductions: '0',
        net: '10000000',
      },
    })

    const insufficientRes = await request(server)
      .post('/finance-integrations/payroll-runs/post')
      .set('Authorization', tokens.TREASURER)
      .send({
        payrollRunId: RUN_DEC_ORIG,
        cashAccountId,
        transactionDate: '2026-12-04',
        allocations: [{ fundId: bosFundId, amount: 10_000_000 }],
      })
      .expect(409)
    expect(insufficientRes.body.code).toBe('INSUFFICIENT_BALANCE')
  })
})
