import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { Readable } from 'node:stream'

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
import {
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common'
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
import { StorageService } from '../src/core/storage/storage.service.js'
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

const ACTOR_IDS = {
  OPERATOR: '11111111-1111-4111-8111-111111111101',
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
  STUDENT_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  STUDENT_B: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
} as const

type ActorKey = keyof typeof ACTOR_IDS

const ACADEMIC_YEAR_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const GRADE_7_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddd07'

const FINANCE_STAFF_PERMISSIONS = [
  'payroll-components.read',
  'payroll-salaries.read',
  'payroll-salaries.update',
  'payroll-runs.read',
  'payroll-runs.create',
  'payroll-runs.update',
  'payroll-payslips.read',
  'employees.read',
  'admissions.read',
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
  'students.read',
  'admissions.read',
]

const STUDENT_PERMISSIONS = [
  'dashboards.read-own',
  'students.read-own',
  'finance-bills.read-own',
  'finance-savings.read-own',
]

const ROLE_IDENTITIES: Record<ActorKey, Identity> = {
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
  STUDENT_A: {
    userId: ACTOR_IDS.STUDENT_A,
    identifier: 'santri-a',
    sessionId: '55555555-5555-4555-8555-555555555511',
    roles: ['STUDENT'],
    permissions: STUDENT_PERMISSIONS,
  },
  STUDENT_B: {
    userId: ACTOR_IDS.STUDENT_B,
    identifier: 'santri-b',
    sessionId: '55555555-5555-4555-8555-555555555512',
    roles: ['STUDENT'],
    permissions: STUDENT_PERMISSIONS,
  },
}

const STUB_APPLICANT_A: AdmissionApplicationRef = {
  id: 'ffffffff-ffff-4fff-8fff-ffffffffff01',
  userId: ACTOR_IDS.STUDENT_A,
  registrationNumber: 'PPDB-2026-0001',
  fullName: 'Calon Santri A',
  status: 'ACCEPTED',
  waveId: '12121212-1212-4121-8121-121212121212',
  waveName: 'Gelombang 1',
  targetGradeId: GRADE_7_ID,
}

const STUB_STUDENT_A: StudentLookupRef = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01',
  userId: ACTOR_IDS.STUDENT_A,
  nis: '241001',
  nisn: '0000000001',
  status: 'ACTIVE',
  gradeId: GRADE_7_ID,
  gradeName: 'Kelas 7',
  fullName: 'Santri A',
}

const STUB_STUDENT_B: StudentLookupRef = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02',
  userId: ACTOR_IDS.STUDENT_B,
  nis: '241002',
  nisn: '0000000002',
  status: 'ACTIVE',
  gradeId: GRADE_7_ID,
  gradeName: 'Kelas 7',
  fullName: 'Santri B',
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

describe('Finance Stage 2 End-to-End Verification (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorKey, string>
  let studentAPromoted = false
  const storedProofs = new Map<string, { buffer: Buffer; mimeType: string }>()
  const auditCreate = vi.fn().mockResolvedValue(undefined)

  let cashAccountId: string
  let sppFeeTypeId: string
  let ppdbPackageId: string
  let ppdbGedungFeeTypeId: string
  let ppdbSeragamFeeTypeId: string
  let ppdbBukuFeeTypeId: string
  let ujianFeeTypeId: string
  let sppFundId: string
  let sppInflowCategoryId: string
  let coa1201Id: string
  let coa1202Id: string
  let coa3101Id: string
  let coa3201Id: string
  let coa4101Id: string
  let coa4901Id: string
  let coa5107Id: string

  const todayWib = schoolDate(new Date(), 'Asia/Jakarta')
  const yesterdayWib = new Date(todayWib.getTime() - 86_400_000)
  const todayStr = formatWibDate(todayWib)
  const yesterdayStr = formatWibDate(yesterdayWib)
  const monthStartStr = `${todayStr.slice(0, 7)}-01`
  const currentYear = Number(todayStr.slice(0, 4))
  const currentMonth = Number(todayStr.slice(5, 7))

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
      ppdbSeragam,
      ppdbBuku,
      ujianFeeType,
      sppFund,
      c1201,
      c1202,
      c3101,
      c3201,
      c4101,
      c4901,
      c5107,
    ] = await Promise.all([
      prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'SPP_BULANAN' } }),
      prisma.feePackage.findUniqueOrThrow({
        where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
      }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_GEDUNG' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_SERAGAM' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_BUKU' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'UJIAN' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1201' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1202' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '3101' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '3201' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4101' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4901' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '5107' } }),
    ])

    const sppInflow = await prisma.transactionCategory.findUniqueOrThrow({
      where: { fundId_code: { fundId: sppFund.id, code: 'UANG_SPP' } },
    })

    cashAccountId = kasTunai.id
    sppFeeTypeId = sppFeeType.id
    ppdbPackageId = ppdbPkg.id
    ppdbGedungFeeTypeId = ppdbGedung.id
    ppdbSeragamFeeTypeId = ppdbSeragam.id
    ppdbBukuFeeTypeId = ppdbBuku.id
    ujianFeeTypeId = ujianFeeType.id
    sppFundId = sppFund.id
    sppInflowCategoryId = sppInflow.id
    coa1201Id = c1201.id
    coa1202Id = c1202.id
    coa3101Id = c3101.id
    coa3201Id = c3201.id
    coa4101Id = c4101.id
    coa4901Id = c4901.id
    coa5107Id = c5107.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = {
      OPERATOR: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OPERATOR, type: 'access' })}`,
      FINANCE_STAFF: `Bearer ${jwt.sign({ sub: ACTOR_IDS.FINANCE_STAFF, type: 'access' })}`,
      TREASURER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TREASURER, type: 'access' })}`,
      PRINCIPAL: `Bearer ${jwt.sign({ sub: ACTOR_IDS.PRINCIPAL, type: 'access' })}`,
      STUDENT_A: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STUDENT_A, type: 'access' })}`,
      STUDENT_B: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STUDENT_B, type: 'access' })}`,
    }

    const identityBySub = new Map<string, Identity>(
      Object.values(ROLE_IDENTITIES).map((item) => [item.userId, item]),
    )

    const currentStudents = (): StudentLookupRef[] =>
      studentAPromoted ? [STUB_STUDENT_A, STUB_STUDENT_B] : [STUB_STUDENT_B]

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
      .overrideProvider(StorageService)
      .useValue({
        uploadFile: (buffer: Buffer, key: string, mimeType: string) => {
          storedProofs.set(key, { buffer, mimeType })
          return Promise.resolve(key)
        },
        deleteObject: (key: string) => {
          storedProofs.delete(key)
          return Promise.resolve()
        },
        getObject: (key: string) => {
          const item = storedProofs.get(key)
          if (!item) {
            return Promise.reject(new NotFoundException('File not found'))
          }
          return Promise.resolve({
            stream: Readable.from(item.buffer),
            contentType: item.mimeType,
            contentLength: item.buffer.length,
          })
        },
      })
      .overrideProvider(IStudentLookupPort)
      .useValue({
        searchStudents: vi.fn(
          (query?: { gradeId?: string; search?: string }) => {
            const list = currentStudents().filter((s) =>
              query?.gradeId ? s.gradeId === query.gradeId : true,
            )
            const term = query?.search?.trim().toLowerCase()
            if (!term) return Promise.resolve(list)
            return Promise.resolve(
              list.filter(
                (s) =>
                  s.nis.toLowerCase().includes(term) ||
                  (s.fullName?.toLowerCase().includes(term) ?? false),
              ),
            )
          },
        ),
        findStudentIdByUserId: vi.fn((userId: string) =>
          Promise.resolve(
            currentStudents().find((s) => s.userId === userId)?.id ?? null,
          ),
        ),
        listByIds: vi.fn((ids: readonly string[]) =>
          Promise.resolve(
            currentStudents()
              .filter((s) => ids.includes(s.id))
              .map((s) => ({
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
        listApplications: vi.fn().mockResolvedValue([STUB_APPLICANT_A]),
        findByUserIds: vi.fn((userIds: readonly string[]) =>
          Promise.resolve(
            userIds.includes(ACTOR_IDS.STUDENT_A) ? [STUB_APPLICANT_A] : [],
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
    studentAPromoted = false
    storedProofs.clear()
    auditCreate.mockClear()
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "cashier_deposit_items",
        "cashier_deposits",
        "transfer_confirmation_items",
        "transfer_confirmations",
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

  it('preserves applicant-to-student continuity via payerUserId across PPDB package billing, partial payment, /me/finance endpoints, receipt, and arrears report', async () => {
    const ppdbBillRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feePackageId: ppdbPackageId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: null,
        note: 'Paket PPDB bebas cicilan',
      })
      .expect(201)

    const billData = ppdbBillRes.body.data as {
      id: string
      billNumber: string
      payerKind: string
      payerUserId: string
      studentId: string | null
      admissionApplicationId: string | null
      dueDate: string | null
      totalAmount: number
      items: { id: string; feeTypeId: string; amount: number }[]
    }

    expect(billData.billNumber).toMatch(/^INV-\d{6}-\d{4}$/)
    expect(billData.payerKind).toBe('APPLICANT')
    expect(billData.payerUserId).toBe(ACTOR_IDS.STUDENT_A)
    expect(billData.studentId).toBeNull()
    expect(billData.admissionApplicationId).toBe(STUB_APPLICANT_A.id)
    expect(billData.dueDate).toBeNull()
    expect(billData.totalAmount).toBe(1_500_000)
    expect(billData.items).toHaveLength(3)
    expect(billData.items.map((i) => i.amount)).toEqual([
      900_000, 400_000, 200_000,
    ])

    const gedungItem = billData.items.find(
      (i) => i.feeTypeId === ppdbGedungFeeTypeId,
    )!
    const seragamItem = billData.items.find(
      (i) => i.feeTypeId === ppdbSeragamFeeTypeId,
    )!
    const bukuItem = billData.items.find(
      (i) => i.feeTypeId === ppdbBukuFeeTypeId,
    )!
    expect(bukuItem.amount).toBe(200_000)

    const payRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          { billId: billData.id, billItemId: gedungItem.id, amount: 200_000 },
          { billId: billData.id, billItemId: seragamItem.id, amount: 100_000 },
        ],
        note: 'Cicilan 1 PPDB',
      })
      .expect(201)

    const paymentData = payRes.body.data as {
      id: string
      receiptNumber: string
      payerUserId: string
      totalAmount: number
    }
    expect(paymentData.receiptNumber).toMatch(/^KWT-\d{6}-\d{4}$/)
    expect(paymentData.payerUserId).toBe(ACTOR_IDS.STUDENT_A)
    expect(paymentData.totalAmount).toBe(300_000)

    studentAPromoted = true

    const summaryRes = await request(server)
      .get('/me/finance/summary')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(summaryRes.body.data).toMatchObject({
      runningInstallmentRemaining: 1_200_000,
      overdueAmount: 0,
      totalRemaining: 1_200_000,
      unpaidBillCount: 1,
      totalPaidAmount: 300_000,
      paymentCount: 1,
      savingsBalance: 0,
    })

    const savingsRes = await request(server)
      .get('/me/finance/savings')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(savingsRes.body.data).toEqual([])
    expect(savingsRes.body.meta.currentBalance).toBe(0)

    const billsRes = await request(server)
      .get('/me/finance/bills')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(billsRes.body.data).toHaveLength(1)
    expect(billsRes.body.data[0]).toMatchObject({
      id: billData.id,
      payerUserId: ACTOR_IDS.STUDENT_A,
      status: 'PARTIAL',
      totalAmount: 1_500_000,
      paidAmount: 300_000,
      remainingAmount: 1_200_000,
    })

    const paymentsRes = await request(server)
      .get('/me/finance/payments')
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(paymentsRes.body.data).toHaveLength(1)
    expect(paymentsRes.body.data[0]).toMatchObject({
      id: paymentData.id,
      receiptNumber: paymentData.receiptNumber,
      totalAmount: 300_000,
    })

    const receiptRes = await request(server)
      .get(`/me/finance/payments/${paymentData.id}/receipt`)
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)
    expect(receiptRes.body.data).toMatchObject({
      paymentId: paymentData.id,
      receiptNumber: paymentData.receiptNumber,
      payerUserId: ACTOR_IDS.STUDENT_A,
      totalAmount: 300_000,
      remainingAmount: 1_200_000,
      school: {
        name: 'MTs Persis 241 Al-Ikhlash',
        nsm: '121232050001',
        npsn: '20277777',
      },
    })
    expect(receiptRes.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          billItemId: gedungItem.id,
          amount: 200_000,
          billItemTotalAmount: 900_000,
          billItemPaidAmount: 200_000,
          billItemRemainingAmount: 700_000,
        }),
        expect.objectContaining({
          billItemId: seragamItem.id,
          amount: 100_000,
          billItemTotalAmount: 400_000,
          billItemPaidAmount: 100_000,
          billItemRemainingAmount: 300_000,
        }),
      ]),
    )
    expect(receiptRes.body.data.bills[0]).toMatchObject({
      billId: billData.id,
      totalAmount: 1_500_000,
      paidAmount: 300_000,
      remainingAmount: 1_200_000,
      status: 'PARTIAL',
    })

    const arrearsRes = await request(server)
      .get(`/finance-reports/arrears?asOfDate=${todayStr}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    const studentAArrear = (
      arrearsRes.body.data.items as {
        payerUserId: string
        runningInstallmentRemaining: number
        overdueAmount: number
        totalRemaining: number
      }[]
    ).find((item) => item.payerUserId === ACTOR_IDS.STUDENT_A)!
    expect(studentAArrear).toMatchObject({
      runningInstallmentRemaining: 1_200_000,
      overdueAmount: 0,
      totalRemaining: 1_200_000,
    })
  })

  it('handles bulk SPP idempotency with 100% concession, opening balance bills, WAIVER/WRITEOFF adjustments, payments, and 409 INSUFFICIENT_SAVINGS_BALANCE void guard', async () => {
    studentAPromoted = true

    await request(server)
      .post('/finance-fee-configs/concessions')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: ACTOR_IDS.STUDENT_B,
        feeTypeId: sppFeeTypeId,
        discountType: 'PERCENTAGE',
        discountValue: 100,
        effectiveFrom: monthStartStr,
        effectiveTo: null,
        reason: 'Beasiswa 100% Anak Guru',
      })
      .expect(201)

    const bulkRun1 = await request(server)
      .post('/finance-bills/bulk-spp')
      .set('Authorization', tokens.TREASURER)
      .send({
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        periodYear: currentYear,
        periodMonth: currentMonth,
        issueDate: todayStr,
        dueDate: todayStr,
        gradeId: GRADE_7_ID,
      })
      .expect(201)

    expect(bulkRun1.body.data.createdCount).toBe(2)
    expect(bulkRun1.body.data.skippedCount).toBe(0)
    expect(bulkRun1.body.data.bills).toHaveLength(2)

    const bulkBills = bulkRun1.body.data.bills as {
      id: string
      payerUserId: string
      status: string
      totalAmount: number
      waivedAmount: number
      remainingAmount: number
      issueJournalEntryId: string
      items: { id: string }[]
      adjustments: { id: string; journalEntryId: string }[]
    }[]
    const sppBillA = bulkBills.find(
      (b) => b.payerUserId === ACTOR_IDS.STUDENT_A,
    )!
    const sppBillB = bulkBills.find(
      (b) => b.payerUserId === ACTOR_IDS.STUDENT_B,
    )!

    expect(sppBillA.status).toBe('OPEN')
    expect(sppBillA.remainingAmount).toBe(150_000)

    expect(sppBillB.status).toBe('WAIVED')
    expect(sppBillB.totalAmount).toBe(150_000)
    expect(sppBillB.waivedAmount).toBe(150_000)
    expect(sppBillB.remainingAmount).toBe(0)
    expect(sppBillB.adjustments).toHaveLength(1)

    const [bIssueJournal, bWaiverJournal] = await Promise.all([
      prisma.journalEntry.findUniqueOrThrow({
        where: { id: sppBillB.issueJournalEntryId },
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      }),
      prisma.journalEntry.findUniqueOrThrow({
        where: { id: sppBillB.adjustments[0].journalEntryId },
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      }),
    ])
    expect(bIssueJournal.sourceType).toBe('BILL_ISSUE')
    expect(bWaiverJournal.sourceType).toBe('BILL_WAIVER')
    expect(bWaiverJournal.lines[0]?.accountId).toBe(coa4901Id)
    expect(bWaiverJournal.lines[1]?.accountId).toBe(coa1201Id)

    const bulkRun2 = await request(server)
      .post('/finance-bills/bulk-spp')
      .set('Authorization', tokens.TREASURER)
      .send({
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        periodYear: currentYear,
        periodMonth: currentMonth,
        issueDate: todayStr,
        dueDate: todayStr,
        gradeId: GRADE_7_ID,
      })
      .expect(201)
    expect(bulkRun2.body.data).toMatchObject({
      createdCount: 0,
      skippedCount: 2,
      bills: [],
    })

    const openingSppRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: yesterdayStr,
        isOpeningBalance: true,
        amount: 200_000,
      })
      .expect(201)

    const openingPpdbRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_B,
        feeTypeId: ppdbGedungFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: null,
        isOpeningBalance: true,
        amount: 250_000,
      })
      .expect(201)

    const [openingSppJournal, openingPpdbJournal] = await Promise.all([
      prisma.journalEntry.findUniqueOrThrow({
        where: { id: openingSppRes.body.data.issueJournalEntryId as string },
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      }),
      prisma.journalEntry.findUniqueOrThrow({
        where: { id: openingPpdbRes.body.data.issueJournalEntryId as string },
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      }),
    ])
    expect(openingSppJournal.sourceType).toBe('OPENING_BALANCE')
    expect(openingSppJournal.lines[0]?.accountId).toBe(coa1201Id)
    expect(openingSppJournal.lines[1]?.accountId).toBe(coa3101Id)

    expect(openingPpdbJournal.sourceType).toBe('OPENING_BALANCE')
    expect(openingPpdbJournal.lines[0]?.accountId).toBe(coa1202Id)
    expect(openingPpdbJournal.lines[1]?.accountId).toBe(coa3201Id)

    const waiverRes = await request(server)
      .post(`/finance-bills/${sppBillA.id}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WAIVER',
        itemId: sppBillA.items[0].id,
        amount: 30_000,
        reason: 'Keringanan SPP',
        adjustmentDate: todayStr,
      })
      .expect(200)
    expect(waiverRes.body.data.waivedAmount).toBe(30_000)
    expect(waiverRes.body.data.remainingAmount).toBe(120_000)

    const writeoffRes = await request(server)
      .post(`/finance-bills/${sppBillA.id}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WRITEOFF',
        itemId: sppBillA.items[0].id,
        amount: 20_000,
        reason: 'Penghapusan sebagian piutang',
        adjustmentDate: todayStr,
      })
      .expect(200)
    expect(writeoffRes.body.data.writtenOffAmount).toBe(20_000)
    expect(writeoffRes.body.data.remainingAmount).toBe(100_000)

    const writeoffJournal = await prisma.journalEntry.findFirstOrThrow({
      where: { sourceType: 'BILL_WRITEOFF', sourceId: sppBillA.id },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(writeoffJournal.lines[0]?.accountId).toBe(coa5107Id)
    expect(writeoffJournal.lines[1]?.accountId).toBe(coa1201Id)

    const payARes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: sppBillA.id,
            billItemId: sppBillA.items[0].id,
            amount: 100_000,
          },
        ],
      })
      .expect(201)
    expect(payARes.body.data.totalAmount).toBe(100_000)

    const payBRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_B,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'TRANSFER',
        allocations: [
          {
            billId: openingPpdbRes.body.data.id as string,
            billItemId: openingPpdbRes.body.data.items[0].id as string,
            amount: 50_000,
          },
        ],
      })
      .expect(201)
    expect(payBRes.body.data.totalAmount).toBe(50_000)

    const voidPaidBill = await request(server)
      .post(`/finance-bills/${sppBillA.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Tidak boleh void tagihan terbayar' })
      .expect(409)
    expect(voidPaidBill.body.code).toBe('BILL_HAS_PAYMENTS')

    const ujianRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: ujianFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
      })
      .expect(201)

    const voidUnpaidBill = await request(server)
      .post(`/finance-bills/${ujianRes.body.data.id as string}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Salah terbit tagihan ujian' })
      .expect(200)
    expect(voidUnpaidBill.body.data.status).toBe('VOIDED')

    const voidPayB = await request(server)
      .post(`/finance-payments/${payBRes.body.data.id as string}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Koreksi pembayaran B' })
      .expect(200)
    expect(voidPayB.body.data.status).toBe('VOIDED')

    const restoredOpeningPpdb = await prisma.studentBill.findUniqueOrThrow({
      where: { id: openingPpdbRes.body.data.id as string },
    })
    expect(restoredOpeningPpdb.status).toBe('OPEN')
    expect(Number(restoredOpeningPpdb.paidAmount.toString())).toBe(0)

    const depARes = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)
    const depositAId = depARes.body.data.id as string
    expect(depARes.body.data.balanceAfter).toBe(100_000)

    const depBRes = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_B,
        transactionDate: todayStr,
        cashAccountId,
        amount: 150_000,
      })
      .expect(201)
    expect(depBRes.body.data.balanceAfter).toBe(150_000)

    const wdrARes = await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 70_000,
      })
      .expect(201)
    expect(wdrARes.body.data.balanceAfter).toBe(30_000)

    const voidDepRes = await request(server)
      .post(`/finance-savings/transactions/${depositAId}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Void setoran setelah penarikan' })
      .expect(409)
    expect(voidDepRes.body.code).toBe('INSUFFICIENT_SAVINGS_BALANCE')
  })

  it('enforces cross-student isolation (404 cross-student receipt) and Stage 2 RBAC matrix across STUDENT, OPERATOR, FINANCE_STAFF, and PRINCIPAL', async () => {
    studentAPromoted = true

    const billARes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: todayStr,
      })
      .expect(201)
    const billAId = billARes.body.data.id as string
    const billAItemId = billARes.body.data.items[0].id as string

    const billBRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_B,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: todayStr,
      })
      .expect(201)
    const billBId = billBRes.body.data.id as string
    const billBItemId = billBRes.body.data.items[0].id as string

    const payARes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          { billId: billAId, billItemId: billAItemId, amount: 50_000 },
        ],
      })
      .expect(201)
    const paymentAId = payARes.body.data.id as string

    const payBRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_B,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          { billId: billBId, billItemId: billBItemId, amount: 50_000 },
        ],
      })
      .expect(201)
    const paymentBId = payBRes.body.data.id as string

    const depARes = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)
    const depositAId = depARes.body.data.id as string

    await request(server)
      .get(`/me/finance/payments/${paymentBId}/receipt`)
      .set('Authorization', tokens.STUDENT_A)
      .expect(404)

    await request(server)
      .get(`/me/finance/payments/${paymentAId}/receipt`)
      .set('Authorization', tokens.STUDENT_A)
      .expect(200)

    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.STUDENT_A)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
      })
      .expect(403)

    await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.STUDENT_A)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          { billId: billAId, billItemId: billAItemId, amount: 10_000 },
        ],
      })
      .expect(403)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.STUDENT_A)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 10_000,
      })
      .expect(403)

    await request(server)
      .get('/finance-reports/arrears')
      .set('Authorization', tokens.STUDENT_A)
      .expect(403)

    await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.STUDENT_A)
      .expect(403)

    await request(server)
      .get('/finance-bills')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/me/finance/summary')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .post(`/finance-bills/${billAId}/adjust`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        kind: 'WAIVER',
        itemId: billAItemId,
        amount: 10_000,
        reason: 'Staff adjust attempt',
      })
      .expect(403)

    await request(server)
      .post(`/finance-bills/${billAId}/void`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ voidReason: 'Staff void bill attempt' })
      .expect(403)

    await request(server)
      .post(`/finance-payments/${paymentAId}/void`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ voidReason: 'Staff void payment attempt' })
      .expect(403)

    await request(server)
      .post(`/finance-savings/transactions/${depositAId}/void`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ voidReason: 'Staff void savings attempt' })
      .expect(403)

    await request(server)
      .post('/finance-fee-configs/types')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        code: 'TEST_FEE',
        name: 'Test Fee',
        fundId: sppFundId,
        categoryId: sppInflowCategoryId,
        receivableCoaId: coa1201Id,
        revenueCoaId: coa4101Id,
        billingCycle: 'ONE_TIME',
        defaultAmount: 50_000,
      })
      .expect(403)

    await request(server)
      .get('/finance-reports/arrears')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    await request(server)
      .get('/finance-reports/savings-recap')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    for (const reportType of ['arrears', 'savings-recap'] as const) {
      const exportRes = await request(server)
        .get(
          `/finance-reports/${reportType}/export?format=xlsx&asOfDate=${todayStr}`,
        )
        .set('Authorization', tokens.PRINCIPAL)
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
      expect(wb.worksheets[0]?.getCell(1, 1).text).toContain(
        'MTs Persis 241 Al-Ikhlash',
      )
    }

    await request(server)
      .get('/me/finance/summary')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(403)

    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
      })
      .expect(403)

    await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          { billId: billAId, billItemId: billAItemId, amount: 10_000 },
        ],
      })
      .expect(403)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 10_000,
      })
      .expect(403)

    await request(server)
      .post(`/finance-bills/${billAId}/adjust`)
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        kind: 'WAIVER',
        itemId: billAItemId,
        amount: 10_000,
        reason: 'Principal adjust attempt',
      })
      .expect(403)

    await request(server)
      .post(`/finance-bills/${billAId}/void`)
      .set('Authorization', tokens.PRINCIPAL)
      .send({ voidReason: 'Principal void attempt' })
      .expect(403)

    await request(server)
      .post(`/finance-payments/${paymentAId}/void`)
      .set('Authorization', tokens.PRINCIPAL)
      .send({ voidReason: 'Principal void payment attempt' })
      .expect(403)

    await request(server)
      .post(`/finance-savings/transactions/${depositAId}/void`)
      .set('Authorization', tokens.PRINCIPAL)
      .send({ voidReason: 'Principal void savings attempt' })
      .expect(403)

    await request(server)
      .post('/finance-fee-configs/types')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        code: 'TEST_FEE_2',
        name: 'Test Fee 2',
        fundId: sppFundId,
        categoryId: sppInflowCategoryId,
        receivableCoaId: coa1201Id,
        revenueCoaId: coa4101Id,
        billingCycle: 'ONE_TIME',
        defaultAmount: 50_000,
      })
      .expect(403)
  })

  it('maintains mathematical ISAK 35 Balance Sheet consistency across unrestricted, restricted, total, 120x receivables, and 2101 savings liability', async () => {
    const ppdbBillRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feePackageId: ppdbPackageId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: null,
      })
      .expect(201)
    const ppdbGedungItem = (
      ppdbBillRes.body.data.items as { id: string; feeTypeId: string }[]
    ).find((i) => i.feeTypeId === ppdbGedungFeeTypeId)!

    await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: ppdbBillRes.body.data.id as string,
            billItemId: ppdbGedungItem.id,
            amount: 300_000,
          },
        ],
      })
      .expect(201)

    studentAPromoted = true

    await request(server)
      .post('/finance-fee-configs/concessions')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: ACTOR_IDS.STUDENT_B,
        feeTypeId: sppFeeTypeId,
        discountType: 'PERCENTAGE',
        discountValue: 100,
        effectiveFrom: monthStartStr,
        effectiveTo: null,
        reason: 'Beasiswa Penuh',
      })
      .expect(201)

    const bulkRes = await request(server)
      .post('/finance-bills/bulk-spp')
      .set('Authorization', tokens.TREASURER)
      .send({
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        periodYear: currentYear,
        periodMonth: currentMonth,
        issueDate: todayStr,
        dueDate: yesterdayStr,
        gradeId: GRADE_7_ID,
      })
      .expect(201)
    const sppBillA = (
      bulkRes.body.data.bills as {
        id: string
        payerUserId: string
        items: { id: string }[]
      }[]
    ).find((b) => b.payerUserId === ACTOR_IDS.STUDENT_A)!

    await request(server)
      .post(`/finance-bills/${sppBillA.id}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WAIVER',
        itemId: sppBillA.items[0].id,
        amount: 30_000,
        reason: 'Potongan SPP',
        adjustmentDate: todayStr,
      })
      .expect(200)

    await request(server)
      .post(`/finance-bills/${sppBillA.id}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WRITEOFF',
        itemId: sppBillA.items[0].id,
        amount: 20_000,
        reason: 'Penghapusan sebagian SPP',
        adjustmentDate: todayStr,
      })
      .expect(200)

    await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: ACTOR_IDS.STUDENT_A,
        paymentDate: todayStr,
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [
          {
            billId: sppBillA.id,
            billItemId: sppBillA.items[0].id,
            amount: 40_000,
          },
        ],
      })
      .expect(201)

    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_A,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: yesterdayStr,
        isOpeningBalance: true,
        amount: 200_000,
      })
      .expect(201)

    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: ACTOR_IDS.STUDENT_B,
        feeTypeId: ujianFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: todayStr,
        dueDate: todayStr,
        amount: 100_000,
      })
      .expect(201)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 200_000,
        isOpeningBalance: true,
      })
      .expect(201)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_B,
        transactionDate: todayStr,
        cashAccountId,
        amount: 150_000,
      })
      .expect(201)

    await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: ACTOR_IDS.STUDENT_A,
        transactionDate: todayStr,
        cashAccountId,
        amount: 50_000,
      })
      .expect(201)

    const [bsRes, arrearsRes, savingsRecapRes, dashRes, actRes] =
      await Promise.all([
        request(server)
          .get(`/finance-reports/balance-sheet?asOfDate=${todayStr}`)
          .set('Authorization', tokens.PRINCIPAL)
          .expect(200),
        request(server)
          .get(`/finance-reports/arrears?asOfDate=${todayStr}`)
          .set('Authorization', tokens.PRINCIPAL)
          .expect(200),
        request(server)
          .get(`/finance-reports/savings-recap?asOfDate=${todayStr}`)
          .set('Authorization', tokens.PRINCIPAL)
          .expect(200),
        request(server)
          .get('/finance-dashboard')
          .set('Authorization', tokens.PRINCIPAL)
          .expect(200),
        request(server)
          .get(
            `/finance-reports/activity?fromDate=${monthStartStr}&toDate=${todayStr}`,
          )
          .set('Authorization', tokens.PRINCIPAL)
          .expect(200),
      ])

    const bs = bsRes.body.data as {
      isBalanced: boolean
      assetItems: { accountCode: string; total: number }[]
      liabilityItems: { accountCode: string; total: number }[]
      totals: {
        assets: { unrestricted: number; restricted: number; total: number }
        liabilities: {
          unrestricted: number
          restricted: number
          total: number
        }
        netAssets: { unrestricted: number; restricted: number; total: number }
      }
    }

    expect(bs.isBalanced).toBe(true)
    expect(bs.totals.assets.unrestricted).toBeGreaterThan(0)
    expect(bs.totals.assets.restricted).toBeGreaterThan(0)
    expect(bs.totals.assets.unrestricted).toBe(
      bs.totals.liabilities.unrestricted + bs.totals.netAssets.unrestricted,
    )
    expect(bs.totals.assets.restricted).toBe(
      bs.totals.liabilities.restricted + bs.totals.netAssets.restricted,
    )
    expect(bs.totals.assets.total).toBe(
      bs.totals.liabilities.total + bs.totals.netAssets.total,
    )
    expect(actRes.body.data.endingNetAssets).toEqual(bs.totals.netAssets)

    const [billRemainingRows, savingsBalanceRows] = await Promise.all([
      prisma.$queryRaw<{ remaining: string }[]>`
        SELECT COALESCE(SUM(total_amount - waived_amount - written_off_amount - paid_amount), 0)::text AS remaining
        FROM student_bills
        WHERE status <> 'VOIDED'
      `,
      prisma.$queryRaw<{ total: string }[]>`
        SELECT COALESCE(SUM(current_balance), 0)::text AS total
        FROM student_savings_accounts
      `,
    ])

    const openBillRemainingSum = Number(billRemainingRows[0]?.remaining ?? '0')
    const savingsAccountSum = Number(savingsBalanceRows[0]?.total ?? '0')

    const bsReceivables120x = bs.assetItems
      .filter((item) => item.accountCode.startsWith('120'))
      .reduce((sum, item) => sum + item.total, 0)
    const bsSavings2101 =
      bs.liabilityItems.find((item) => item.accountCode === '2101')?.total ?? 0

    expect(openBillRemainingSum).toBe(1_560_000)
    expect(bsReceivables120x).toBe(openBillRemainingSum)
    expect(arrearsRes.body.data.totals.totalRemaining).toBe(
      openBillRemainingSum,
    )
    expect(dashRes.body.data.totalReceivables).toBe(openBillRemainingSum)

    expect(savingsAccountSum).toBe(300_000)
    expect(bsSavings2101).toBe(savingsAccountSum)
    expect(savingsRecapRes.body.data.totals.totalSavingsLiability).toBe(
      savingsAccountSum,
    )
    expect(dashRes.body.data.totalSavingsLiability).toBe(savingsAccountSum)
  })
})
