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
import { schoolDate } from '@mts241alikhlash/nest-core/time'
import { seedFinance } from '../prisma/seeds/finance-seed-data.js'
import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/core/database/prisma.service.js'
import {
  IAdmissionLookupPort,
  type AdmissionApplicationRef,
} from '../src/platform/admission-lookup/admission-lookup.port.js'
import { ISchoolProfilePort } from '../src/platform/school-profile/school-profile.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
} from '../src/platform/student-lookup/student-lookup.port.js'
import { formatWibDate } from '../src/shared/domain/date.policy.js'

const STAFF_USER_ID = '11111111-1111-4111-8111-111111111103'
const STUDENT_A_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const STUDENT_B_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02'
const STUDENT_NO_SAVINGS_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03'
const APPLICANT_USER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
const UNKNOWN_USER_ID = '99999999-9999-4999-8999-999999999999'
const ACADEMIC_YEAR_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const GRADE_7_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddd07'

const STUB_STUDENTS: StudentLookupRef[] = [
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01',
    userId: STUDENT_A_USER_ID,
    nis: '241001',
    nisn: '0000000001',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Pertama',
  },
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02',
    userId: STUDENT_B_USER_ID,
    nis: '241002',
    nisn: '0000000002',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Kedua',
  },
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee03',
    userId: STUDENT_NO_SAVINGS_USER_ID,
    nis: '241003',
    nisn: '0000000003',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Belum Menabung',
  },
]

const STUB_APPLICANT: AdmissionApplicationRef = {
  id: 'ffffffff-ffff-4fff-8fff-ffffffffff01',
  userId: APPLICANT_USER_ID,
  registrationNumber: 'PPDB-2026-0042',
  fullName: 'Calon Santri PPDB',
  status: 'ACCEPTED',
  waveId: '12121212-1212-4121-8121-121212121212',
  waveName: 'Gelombang 1',
  targetGradeId: GRADE_7_ID,
}

const IDENTITIES: Record<string, Identity> = {
  TREASURER: {
    userId: STAFF_USER_ID,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: [
      'finance-dashboards.read',
      'finance-bills.read',
      'finance-bills.create',
      'finance-bills.adjust',
      'finance-payments.read',
      'finance-payments.create',
      'finance-savings.read',
      'finance-savings.transact',
      'finance-reports.read',
      'finance-reports.export',
    ],
  },
  STUDENT_A: {
    userId: STUDENT_A_USER_ID,
    identifier: 'santri-a',
    sessionId: '55555555-5555-4555-8555-555555555511',
    roles: ['STUDENT'],
    permissions: ['finance-bills.read-own', 'finance-savings.read-own'],
  },
  STUDENT_B: {
    userId: STUDENT_B_USER_ID,
    identifier: 'santri-b',
    sessionId: '55555555-5555-4555-8555-555555555512',
    roles: ['STUDENT'],
    permissions: ['finance-bills.read-own', 'finance-savings.read-own'],
  },
  STUDENT_NO_SAVINGS: {
    userId: STUDENT_NO_SAVINGS_USER_ID,
    identifier: 'santri-c',
    sessionId: '55555555-5555-4555-8555-555555555513',
    roles: ['STUDENT'],
    permissions: ['finance-bills.read-own', 'finance-savings.read-own'],
  },
}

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

describe('Finance Stage 2 MeFinance, Reports, Dashboard & ISAK 35 Identities (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<string, string>

  let cashAccountId: string
  let sppFeeTypeId: string
  let ppdbPackageId: string
  let ppdbGedungFeeTypeId: string
  let coa1201Id: string
  let coa1202Id: string
  let coa1203Id: string
  let coa1209Id: string
  let coa2101Id: string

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

    const [
      kasTunai,
      sppFeeType,
      ppdbPkg,
      ppdbGedung,
      c1201,
      c1202,
      c1203,
      c1209,
      c2101,
    ] = await Promise.all([
      prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'SPP_BULANAN' } }),
      prisma.feePackage.findUniqueOrThrow({
        where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
      }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_GEDUNG' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1201' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1202' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1203' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1209' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '2101' } }),
    ])

    cashAccountId = kasTunai.id
    sppFeeTypeId = sppFeeType.id
    ppdbPackageId = ppdbPkg.id
    ppdbGedungFeeTypeId = ppdbGedung.id
    coa1201Id = c1201.id
    coa1202Id = c1202.id
    coa1203Id = c1203.id
    coa1209Id = c1209.id
    coa2101Id = c2101.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = Object.fromEntries(
      Object.entries(IDENTITIES).map(([key, identity]) => [
        key,
        `Bearer ${jwt.sign({ sub: identity.userId, type: 'access' })}`,
      ]),
    )

    const identityBySub = new Map<string, Identity>(
      Object.values(IDENTITIES).map((item) => [item.userId, item]),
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
      .useValue({ create: vi.fn().mockResolvedValue(undefined) })
      .overrideProvider(ISchoolProfilePort)
      .useValue({
        getProfile: vi.fn().mockResolvedValue({
          name: 'MTs Persis 241 Al-Ikhlash',
          email: 'info@mts241.sch.id',
          phone: '0262-123456',
          nsm: '121232050001',
          npsn: '20277777',
          address: 'Garut, Jawa Barat',
        }),
      })
      .overrideProvider(IStudentLookupPort)
      .useValue({
        searchStudents: vi.fn((query?: { search?: string }) => {
          const term = query?.search?.trim().toLowerCase()
          if (!term) return Promise.resolve(STUB_STUDENTS)
          return Promise.resolve(
            STUB_STUDENTS.filter(
              (s) =>
                s.nis.toLowerCase().includes(term) ||
                (s.fullName?.toLowerCase().includes(term) ?? false),
            ),
          )
        }),
        findStudentIdByUserId: vi.fn((userId: string) =>
          Promise.resolve(
            STUB_STUDENTS.find((s) => s.userId === userId)?.id ?? null,
          ),
        ),
        listByIds: vi.fn((ids: readonly string[]) =>
          Promise.resolve(
            STUB_STUDENTS.filter((s) => ids.includes(s.id)).map((s) => ({
              id: s.id,
              userId: s.userId,
              nis: s.nis,
              fullName: s.fullName,
            })),
          ),
        ),
        searchEnrollments: vi.fn().mockResolvedValue([]),
      })
      .overrideProvider(IAdmissionLookupPort)
      .useValue({
        listApplications: vi.fn().mockResolvedValue([STUB_APPLICANT]),
        findByUserIds: vi.fn((userIds: readonly string[]) =>
          Promise.resolve(
            userIds.includes(APPLICANT_USER_ID) ? [STUB_APPLICANT] : [],
          ),
        ),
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
    if (app) await app.close()
    if (prisma) await prisma.$disconnect()
  })

  it('enforces strict student self-service isolation (404 cross-student receipt, 403 staff endpoints, 200 zero-savings) and reconciles arrears, dashboard, ISAK 35 & xlsx exports', async () => {
    const todayWib = schoolDate(new Date(), 'Asia/Jakarta')
    const yesterdayWib = new Date(todayWib.getTime() - 86_400_000)
    const todayStr = formatWibDate(todayWib)
    const yesterdayStr = formatWibDate(yesterdayWib)
    const monthStartStr = `${todayStr.slice(0, 7)}-01`
    const beforeMonthStartStr = formatWibDate(
      new Date(Date.parse(`${monthStartStr}T00:00:00.000Z`) - 86_400_000),
    )

    const ppdbBillRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feePackageId: ppdbPackageId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: null,
        note: 'Paket PPDB bebas cicilan',
      })
      .expect(201)

    const ppdbBillId = ppdbBillRes.body.data.id as string
    const ppdbGedungItem = (
      ppdbBillRes.body.data.items as { id: string; feeTypeId: string }[]
    ).find((i) => i.feeTypeId === ppdbGedungFeeTypeId)!

    await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerUserId: APPLICANT_USER_ID,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: ppdbBillId,
            billItemId: ppdbGedungItem.id,
            amount: 300_000,
          },
        ],
      })
      .expect(201)

    const openBalSppRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_A_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: yesterdayStr,
        isOpeningBalance: true,
        amount: 200_000,
        note: 'Saldo awal tunggakan SPP',
      })
      .expect(201)

    const sppARes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_A_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: yesterdayStr,
        amount: 150_000,
      })
      .expect(201)

    const sppAItemId = sppARes.body.data.items[0].id as string

    await request(server)
      .post(`/finance-bills/${sppARes.body.data.id as string}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WAIVER',
        itemId: sppAItemId,
        amount: 50_000,
        reason: 'Potongan anak guru',
        adjustmentDate: todayStr,
      })
      .expect(200)

    const payARes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerUserId: STUDENT_A_USER_ID,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: sppARes.body.data.id as string,
            billItemId: sppAItemId,
            amount: 40_000,
          },
        ],
      })
      .expect(201)
    const paymentAId = payARes.body.data.id as string

    const sppBRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_B_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: todayStr,
        amount: 180_000,
      })
      .expect(201)

    await request(server)
      .post(`/finance-bills/${sppBRes.body.data.id as string}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WRITEOFF',
        itemId: sppBRes.body.data.items[0].id as string,
        amount: 30_000,
        reason: 'Penghapusan sebagian',
        adjustmentDate: todayStr,
      })
      .expect(200)

    const payBRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerUserId: STUDENT_B_USER_ID,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'TRANSFER',
        allocations: [
          {
            billId: sppBRes.body.data.id as string,
            billItemId: sppBRes.body.data.items[0].id as string,
            amount: 50_000,
          },
        ],
      })
      .expect(201)
    const paymentBId = payBRes.body.data.id as string

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: STUDENT_A_USER_ID,
        transactionDate: monthStartStr,
        cashAccountId,
        amount: 300_000,
        isOpeningBalance: true,
        note: 'Saldo awal tabungan A',
      })
      .expect(201)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: STUDENT_A_USER_ID,
        transactionDate: todayStr,
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)

    await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: STUDENT_A_USER_ID,
        transactionDate: todayStr,
        cashAccountId,
        amount: 75_000,
      })
      .expect(201)

    expect(openBalSppRes.body.data.isOpeningBalance).toBe(true)

    await request(server)
      .get(`/me/finance/payments/${paymentBId}/receipt`)
      .set('Authorization', tokens.STUDENT_A)
      .expect(404)

    const ownReceiptRes = await request(server)
      .get(`/me/finance/payments/${paymentAId}/receipt`)
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(ownReceiptRes.body.data.paymentId).toBe(paymentAId)
    expect(ownReceiptRes.body.data.totalAmount).toBe(40_000)

    const meBillsA = await request(server)
      .get('/me/finance/bills')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(meBillsA.body.data).toHaveLength(2)
    expect(
      (meBillsA.body.data as { payerUserId: string }[]).every(
        (b) => b.payerUserId === STUDENT_A_USER_ID,
      ),
    ).toBe(true)

    const mePaymentsA = await request(server)
      .get('/me/finance/payments')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(mePaymentsA.body.data).toHaveLength(1)
    expect(mePaymentsA.body.data[0].id).toBe(paymentAId)

    const meSummaryA = await request(server)
      .get('/me/finance/summary')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(meSummaryA.body.data).toMatchObject({
      runningInstallmentRemaining: 0,
      overdueAmount: 260_000,
      totalRemaining: 260_000,
      unpaidBillCount: 2,
      totalPaidAmount: 40_000,
      paymentCount: 1,
      savingsBalance: 325_000,
    })

    const meSavingsA = await request(server)
      .get('/me/finance/savings')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(meSavingsA.body.data).toHaveLength(3)
    expect(meSavingsA.body.meta.currentBalance).toBe(325_000)

    const meSummaryNoSav = await request(server)
      .get('/me/finance/summary')
      .set('Authorization', tokens.STUDENT_NO_SAVINGS)
      .expect(200)
    expect(meSummaryNoSav.body.data.savingsAccountId).toBeNull()
    expect(meSummaryNoSav.body.data.savingsBalance).toBe(0)

    const meSavingsEmpty = await request(server)
      .get('/me/finance/savings')
      .set('Authorization', tokens.STUDENT_NO_SAVINGS)
      .expect(200)
    expect(meSavingsEmpty.body.data).toEqual([])
    expect(meSavingsEmpty.body.meta.currentBalance).toBe(0)
    expect(meSavingsEmpty.body.meta.accountId).toBeNull()

    await request(server)
      .get('/finance-reports/arrears')
      .set('Authorization', tokens.STUDENT_A)
      .expect(403)
    await request(server)
      .get('/finance-bills')
      .set('Authorization', tokens.STUDENT_A)
      .expect(403)
    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.STUDENT_A)
      .send({})
      .expect(403)

    const arrearsRes = await request(server)
      .get('/finance-reports/arrears')
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    const arrears = arrearsRes.body.data as {
      items: {
        payerUserId: string
        payerName: string
        payerKind: string
        nis: string | null
        registrationNumber: string | null
        gradeName: string | null
        runningInstallmentRemaining: number
        overdueAmount: number
        totalRemaining: number
      }[]
      totals: {
        runningInstallmentRemaining: number
        overdueAmount: number
        totalRemaining: number
      }
    }

    const ppdbArrear = arrears.items.find(
      (i) => i.payerUserId === APPLICANT_USER_ID,
    )!
    expect(ppdbArrear).toMatchObject({
      payerKind: 'APPLICANT',
      payerName: 'Calon Santri PPDB',
      registrationNumber: 'PPDB-2026-0042',
      runningInstallmentRemaining: 1_200_000,
      overdueAmount: 0,
      totalRemaining: 1_200_000,
    })

    const studentAArrear = arrears.items.find(
      (i) => i.payerUserId === STUDENT_A_USER_ID,
    )!
    expect(studentAArrear).toMatchObject({
      payerKind: 'STUDENT',
      payerName: 'Santri Pertama',
      nis: '241001',
      gradeName: 'Kelas 7',
      runningInstallmentRemaining: 0,
      overdueAmount: 260_000,
      totalRemaining: 260_000,
    })

    const studentBArrear = arrears.items.find(
      (i) => i.payerUserId === STUDENT_B_USER_ID,
    )!
    expect(studentBArrear).toMatchObject({
      runningInstallmentRemaining: 100_000,
      overdueAmount: 0,
      totalRemaining: 100_000,
    })

    expect(arrears.totals).toMatchObject({
      runningInstallmentRemaining: 1_300_000,
      overdueAmount: 260_000,
      totalRemaining: 1_560_000,
    })

    const studentBillsCardRes = await request(server)
      .get(`/finance-reports/student-bills/${STUDENT_A_USER_ID}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(studentBillsCardRes.body.data.summary).toMatchObject({
      totalBilled: 350_000,
      totalWaived: 50_000,
      totalPaid: 40_000,
      overdueAmount: 260_000,
      totalRemaining: 260_000,
    })

    const dashRes = await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(dashRes.body.data).toMatchObject({
      totalReceivables: 1_560_000,
      overdueReceivables: 260_000,
      totalSavingsLiability: 325_000,
    })

    const savingsRecapRes = await request(server)
      .get('/finance-reports/savings-recap')
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(savingsRecapRes.body.data.totals).toMatchObject({
      accountCount: 1,
      totalDeposits: 400_000,
      totalWithdrawals: 75_000,
      totalSavingsLiability: 325_000,
    })

    const savingsRecapBeforeMonth = await request(server)
      .get(`/finance-reports/savings-recap?asOfDate=${beforeMonthStartStr}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(savingsRecapBeforeMonth.body.data.items).toEqual([])
    expect(savingsRecapBeforeMonth.body.data.totals).toMatchObject({
      accountCount: 0,
      totalDeposits: 0,
      totalWithdrawals: 0,
      totalSavingsLiability: 0,
    })

    if (monthStartStr < todayStr) {
      const savingsRecapYesterday = await request(server)
        .get(`/finance-reports/savings-recap?asOfDate=${yesterdayStr}`)
        .set('Authorization', tokens.TREASURER)
        .expect(200)
      expect(savingsRecapYesterday.body.data.totals).toMatchObject({
        accountCount: 1,
        totalDeposits: 300_000,
        totalWithdrawals: 0,
        totalSavingsLiability: 300_000,
      })

      const bsYesterdayRes = await request(server)
        .get(`/finance-reports/balance-sheet?asOfDate=${yesterdayStr}`)
        .set('Authorization', tokens.TREASURER)
        .expect(200)
      expect(bsYesterdayRes.body.data.totals.liabilities.total).toBe(300_000)
    }

    const savingsCardExistingEmpty = await request(server)
      .get(`/finance-reports/savings-card/${STUDENT_NO_SAVINGS_USER_ID}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(savingsCardExistingEmpty.body.data.transactions).toEqual([])
    expect(savingsCardExistingEmpty.body.data.currentBalance).toBe(0)

    const savingsCardA = await request(server)
      .get(`/finance-reports/savings-card/${STUDENT_A_USER_ID}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(savingsCardA.body.data).toMatchObject({
      studentName: 'Santri Pertama',
      nis: '241001',
      totalDeposits: 400_000,
      totalWithdrawals: 75_000,
      currentBalance: 325_000,
    })
    expect(savingsCardA.body.data.transactions).toHaveLength(3)

    await request(server)
      .get(`/finance-reports/savings-card/${UNKNOWN_USER_ID}`)
      .set('Authorization', tokens.TREASURER)
      .expect(404)

    const bsRes = await request(server)
      .get(`/finance-reports/balance-sheet?asOfDate=${todayStr}`)
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    const bs = bsRes.body.data
    expect(bs.isBalanced).toBe(true)
    expect(bs.totals.assets.unrestricted).toBe(
      bs.totals.liabilities.unrestricted + bs.totals.netAssets.unrestricted,
    )
    expect(bs.totals.assets.restricted).toBe(
      bs.totals.liabilities.restricted + bs.totals.netAssets.restricted,
    )
    expect(bs.totals.assets.total).toBe(
      bs.totals.liabilities.total + bs.totals.netAssets.total,
    )

    const actRes = await request(server)
      .get(
        `/finance-reports/activity?fromDate=${monthStartStr}&toDate=${todayStr}`,
      )
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    const act = actRes.body.data
    expect(act.totalContraRevenue.unrestricted).toBe(50_000)
    expect(act.totalExpense.unrestricted).toBe(30_000)
    expect(act.endingNetAssets.unrestricted).toBe(
      bs.totals.netAssets.unrestricted,
    )
    expect(act.endingNetAssets.restricted).toBe(bs.totals.netAssets.restricted)
    expect(act.endingNetAssets.total).toBe(bs.totals.netAssets.total)

    const tbRes = await request(server)
      .get(
        `/finance-reports/trial-balance?fromDate=${monthStartStr}&toDate=${todayStr}`,
      )
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(tbRes.body.data.isBalanced).toBe(true)
    expect(tbRes.body.data.totalDebit).toBe(tbRes.body.data.totalCredit)

    const cfRes = await request(server)
      .get(
        `/finance-reports/cash-flow?fromDate=${monthStartStr}&toDate=${todayStr}`,
      )
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    const cf = cfRes.body.data
    expect(cf.isReconciled).toBe(true)
    expect(cf.netOperating).toBe(390_000)
    expect(cf.netFinancing).toBe(25_000)
    expect(cf.netAdjustments).toBe(300_000)
    expect(cf.endingCash).toBe(715_000)
    expect(cf.endingCash).toBe(dashRes.body.data.totalCashBalance)

    const currentMonthKey = todayStr.slice(0, 7)
    const monthPoint = (
      dashRes.body.data.monthlySeries as {
        month: string
        inflow: number
        outflow: number
      }[]
    ).find((m) => m.month === currentMonthKey)!
    expect(monthPoint.inflow).toBe(390_000)
    expect(monthPoint.outflow).toBe(0)

    const receivablesLedger = await prisma.journalLine.aggregate({
      where: {
        accountId: { in: [coa1201Id, coa1202Id, coa1203Id, coa1209Id] },
      },
      _sum: { debit: true, credit: true },
    })
    const receivablesLedgerNet =
      Number(receivablesLedger._sum.debit?.toString() ?? '0') -
      Number(receivablesLedger._sum.credit?.toString() ?? '0')
    expect(receivablesLedgerNet).toBe(1_560_000)
    expect(receivablesLedgerNet).toBe(dashRes.body.data.totalReceivables)

    const savingsLedger = await prisma.journalLine.aggregate({
      where: { accountId: coa2101Id },
      _sum: { debit: true, credit: true },
    })
    const savingsLedgerNet =
      Number(savingsLedger._sum.credit?.toString() ?? '0') -
      Number(savingsLedger._sum.debit?.toString() ?? '0')
    expect(savingsLedgerNet).toBe(325_000)
    expect(savingsLedgerNet).toBe(
      savingsRecapRes.body.data.totals.totalSavingsLiability,
    )

    for (const [reportType, expectedTotal] of [
      ['arrears', 1_560_000],
      ['savings-recap', 325_000],
    ] as const) {
      const exportRes = await request(server)
        .get(
          `/finance-reports/${reportType}/export?format=xlsx&asOfDate=${todayStr}`,
        )
        .set('Authorization', tokens.TREASURER)
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = []
          res.on('data', (chunk: Buffer) => chunks.push(chunk))
          res.on('end', () => callback(null, Buffer.concat(chunks)))
        })
        .expect(200)
      const buf = exportRes.body as Buffer
      expect(buf.subarray(0, 2).toString('utf8')).toBe('PK')
      const wb = new ExcelJS.Workbook()
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer)
      const sheet = wb.worksheets[0]
      expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
      const lastCol = reportType === 'arrears' ? 9 : 7
      expect(Number(sheet.lastRow!.getCell(lastCol).value)).toBe(expectedTotal)
    }
  })
})
