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
import { StorageService } from '../src/core/storage/storage.service.js'
import {
  IAdmissionLookupPort,
  type AdmissionApplicationRef,
} from '../src/platform/admission-lookup/admission-lookup.port.js'
import {
  ISchoolProfilePort,
  type SchoolProfile,
} from '../src/platform/school-profile/school-profile.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
} from '../src/platform/student-lookup/student-lookup.port.js'

const ACTOR_IDS = {
  OPERATOR: '11111111-1111-4111-8111-111111111101',
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
} as const

type ActorRole = keyof typeof ACTOR_IDS

const STUDENT_1_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const STUDENT_2_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02'
const APPLICANT_USER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
const ACADEMIC_YEAR_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const GRADE_7_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddd07'

const STUB_STUDENTS: StudentLookupRef[] = [
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01',
    userId: STUDENT_1_USER_ID,
    nis: '241001',
    nisn: '0000000001',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Pertama',
  },
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02',
    userId: STUDENT_2_USER_ID,
    nis: '241002',
    nisn: '0000000002',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Kedua',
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
      'finance-bills.read',
      'finance-bills.create',
      'finance-payments.read',
      'finance-payments.create',
      'finance-savings.read',
      'finance-savings.transact',
      'finance-journals.read',
    ],
  },
  TREASURER: {
    userId: ACTOR_IDS.TREASURER,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: [
      'finance-bills.read',
      'finance-bills.create',
      'finance-bills.adjust',
      'finance-bills.void',
      'finance-payments.read',
      'finance-payments.create',
      'finance-payments.void',
      'finance-savings.read',
      'finance-savings.transact',
      'finance-savings.void',
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.approve',
      'finance-transactions.void',
      'finance-periods.close',
      'finance-journals.read',
      'finance-journals.manage',
    ],
  },
  PRINCIPAL: {
    userId: ACTOR_IDS.PRINCIPAL,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['PRINCIPAL'],
    permissions: [
      'finance-bills.read',
      'finance-payments.read',
      'finance-savings.read',
      'finance-journals.read',
    ],
  },
}

const DEFAULT_PROFILE: SchoolProfile = {
  name: 'MTs Persis 241 Al-Ikhlash',
  email: 'info@mts241.sch.id',
  phone: '0262-123456',
  nsm: '121232050001',
  npsn: '20277777',
  address: 'Garut, Jawa Barat',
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

describe('Finance Stage 2 Counter Payments, Concurrency, Proof, Receipt & Void (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>
  const auditCreate = vi.fn().mockResolvedValue(undefined)
  const storedProofs = new Map<string, { buffer: Buffer; mimeType: string }>()
  let schoolProfileValue: SchoolProfile | null = DEFAULT_PROFILE

  let cashAccountId: string
  let cashCoaId: string
  let sppFeeTypeId: string
  let ppdbPackageId: string
  let ppdbGedungFeeTypeId: string
  let ppdbSeragamFeeTypeId: string
  let coa1202Id: string
  let coa2101Id: string
  let sppFundId: string
  let ppdbFundId: string
  let tabunganFundId: string
  let sppOutflowCategoryId: string
  let ppdbGedungCategoryId: string
  let ppdbSeragamCategoryId: string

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
      c1202,
      c2101,
      sppFund,
      ppdbFund,
      tabunganFund,
    ] = await Promise.all([
      prisma.cashAccount.findUniqueOrThrow({ where: { code: 'KAS_TUNAI' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'SPP_BULANAN' } }),
      prisma.feePackage.findUniqueOrThrow({
        where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
      }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_GEDUNG' } }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_SERAGAM' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1202' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '2101' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'PPDB' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'TABUNGAN' } }),
    ])

    const sppOutflow = await prisma.transactionCategory.findFirstOrThrow({
      where: { fundId: sppFund.id, direction: 'OUTFLOW' },
    })

    cashAccountId = kasTunai.id
    cashCoaId = kasTunai.coaAccountId
    sppFeeTypeId = sppFeeType.id
    ppdbPackageId = ppdbPkg.id
    ppdbGedungFeeTypeId = ppdbGedung.id
    ppdbSeragamFeeTypeId = ppdbSeragam.id
    coa1202Id = c1202.id
    coa2101Id = c2101.id
    sppFundId = sppFund.id
    ppdbFundId = ppdbFund.id
    tabunganFundId = tabunganFund.id
    sppOutflowCategoryId = sppOutflow.id
    ppdbGedungCategoryId = ppdbGedung.categoryId
    ppdbSeragamCategoryId = ppdbSeragam.categoryId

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
      .overrideProvider(ISchoolProfilePort)
      .useValue({
        getProfile: vi.fn(() => Promise.resolve(schoolProfileValue)),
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
    storedProofs.clear()
    auditCreate.mockClear()
    schoolProfileValue = DEFAULT_PROFILE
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

  it('prevents concurrent overpayment with FOR UPDATE row locks (exactly 1 wins 201, 1 rejects 409 OVERPAYMENT_NOT_ALLOWED)', async () => {
    const billRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_1_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-04',
        amount: 400_000,
      })
      .expect(201)

    const billId = billRes.body.data.id as string
    const billItemId = billRes.body.data.items[0].id as string

    const payload = {
      payerUserId: STUDENT_1_USER_ID,
      paymentDate: '2026-12-04',
      cashAccountId,
      paymentMethod: 'CASH',
      allocations: [{ billId, billItemId, amount: 300_000 }],
      note: 'Pembayaran parsial',
    }

    const [resA, resB] = await Promise.all([
      request(server)
        .post('/finance-payments')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send(payload),
      request(server)
        .post('/finance-payments')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send(payload),
    ])

    const statuses = [resA.status, resB.status].sort((a, b) => a - b)
    expect(statuses).toEqual([201, 409])

    const winner = resA.status === 201 ? resA : resB
    const loser = resA.status === 409 ? resA : resB

    expect(winner.body.data.receiptNumber).toMatch(/^KWT-202612-\d{4}$/)
    expect(winner.body.data.totalAmount).toBe(300_000)
    expect(loser.body.code).toBe('OVERPAYMENT_NOT_ALLOWED')

    const updatedBill = await prisma.studentBill.findUniqueOrThrow({
      where: { id: billId },
      include: { items: true },
    })
    expect(Number(updatedBill.paidAmount.toString())).toBe(300_000)
    expect(updatedBill.status).toBe('PARTIAL')
    expect(Number(updatedBill.items[0].paidAmount.toString())).toBe(300_000)

    const paymentCount = await prisma.studentPayment.count()
    expect(paymentCount).toBe(1)
  })

  it('records multi-item partial payment on PPDB bill with 1 KWT receipt, balanced BILL_PAYMENT journal ([fundId, categoryId] on Cash debit lines), and school letterhead receipt', async () => {
    const billRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feePackageId: ppdbPackageId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-04',
      })
      .expect(201)

    const billId = billRes.body.data.id as string
    const items = billRes.body.data.items as {
      id: string
      feeTypeId: string
      categoryId: string
    }[]
    const gedungItem = items.find((i) => i.feeTypeId === ppdbGedungFeeTypeId)!
    const seragamItem = items.find((i) => i.feeTypeId === ppdbSeragamFeeTypeId)!

    const payRes = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: APPLICANT_USER_ID,
        paymentDate: '2026-12-04',
        cashAccountId,
        paymentMethod: 'TRANSFER',
        allocations: [
          { billId, billItemId: gedungItem.id, amount: 150_000 },
          { billId, billItemId: seragamItem.id, amount: 100_000 },
        ],
        note: 'Cicilan 1 PPDB',
      })
      .expect(201)

    const payment = payRes.body.data as {
      id: string
      receiptNumber: string
      totalAmount: number
      journalEntryId: string
      allocations: { billItemId: string; amount: number }[]
    }

    expect(payment.receiptNumber).toMatch(/^KWT-202612-\d{4}$/)
    expect(payment.totalAmount).toBe(250_000)
    expect(payment.allocations).toHaveLength(2)

    const journal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: payment.journalEntryId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(journal.sourceType).toBe('BILL_PAYMENT')
    expect(journal.entryNumber).toBe(payment.receiptNumber)
    expect(journal.lines).toHaveLength(4)

    const cashDebitLines = journal.lines.filter(
      (l) => l.accountId === cashCoaId && Number(l.debit.toString()) > 0,
    )
    expect(cashDebitLines).toHaveLength(2)
    expect(
      cashDebitLines.map((l) => ({
        fundId: l.fundId,
        categoryId: l.categoryId,
        debit: Number(l.debit.toString()),
      })),
    ).toEqual([
      {
        fundId: ppdbFundId,
        categoryId: ppdbGedungCategoryId,
        debit: 150_000,
      },
      {
        fundId: ppdbFundId,
        categoryId: ppdbSeragamCategoryId,
        debit: 100_000,
      },
    ])

    const receivableCreditLines = journal.lines.filter(
      (l) => l.accountId === coa1202Id && Number(l.credit.toString()) > 0,
    )
    expect(receivableCreditLines).toHaveLength(2)
    expect(
      receivableCreditLines.every(
        (l) => l.fundId === ppdbFundId && l.categoryId === null,
      ),
    ).toBe(true)

    const receiptRes = await request(server)
      .get(`/finance-payments/${payment.id}/receipt`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    expect(receiptRes.body.data).toMatchObject({
      paymentId: payment.id,
      receiptNumber: payment.receiptNumber,
      payerUserId: APPLICANT_USER_ID,
      payerCode: 'PPDB-2026-0042',
      payerName: 'Calon Santri PPDB',
      totalAmount: 250_000,
      remainingAmount: 1_250_000,
      school: {
        name: 'MTs Persis 241 Al-Ikhlash',
        nsm: '121232050001',
        npsn: '20277777',
      },
    })
    expect(receiptRes.body.data.items).toHaveLength(2)
    expect(receiptRes.body.data.bills[0]).toMatchObject({
      billId,
      paidAmount: 250_000,
      remainingAmount: 1_250_000,
      status: 'PARTIAL',
    })

    schoolProfileValue = null
    const fallbackReceiptRes = await request(server)
      .get(`/finance-payments/${payment.id}/receipt`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(fallbackReceiptRes.body.data.school.name).toBe(
      'MTs Persis 241 Al-Ikhlash',
    )
  })

  it('uploads/downloads proof files, rejects voided proof upload, blocks direct journal reversal, and restores bill PAID -> PARTIAL -> OPEN on void while guarding closed period & balance', async () => {
    const billRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_1_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-04',
      })
      .expect(201)

    const billId = billRes.body.data.id as string
    const billItemId = billRes.body.data.items[0].id as string

    await request(server)
      .post(`/finance-bills/${billId}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WAIVER',
        itemId: billItemId,
        amount: 50_000,
        reason: 'Keringanan',
      })
      .expect(200)

    const pay1Res = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: STUDENT_1_USER_ID,
        paymentDate: '2026-12-04',
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [{ billId, billItemId, amount: 60_000 }],
      })
      .expect(201)
    const pay1Id = pay1Res.body.data.id as string
    const pay1JournalId = pay1Res.body.data.journalEntryId as string

    const pay2Res = await request(server)
      .post('/finance-payments')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerUserId: STUDENT_1_USER_ID,
        paymentDate: '2026-12-04',
        cashAccountId,
        paymentMethod: 'CASH',
        allocations: [{ billId, billItemId, amount: 40_000 }],
      })
      .expect(201)
    const pay2Id = pay2Res.body.data.id as string

    const paidBill = await prisma.studentBill.findUniqueOrThrow({
      where: { id: billId },
    })
    expect(paidBill.status).toBe('PAID')
    expect(Number(paidBill.paidAmount.toString())).toBe(100_000)

    await request(server)
      .post(`/finance-journals/${pay1JournalId}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Direct reverse should be blocked' })
      .expect(409)

    const exeReject = await request(server)
      .put(`/finance-payments/${pay2Id}/proof`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .attach('file', Buffer.from('MZ\x90\x00not-a-pdf'), 'malicious.exe')
      .expect(400)
    expect(exeReject.body.code).toBe('INVALID_PROOF_FILE')

    const pdfBytes = Buffer.from('%PDF-1.4\n%%EOF\n')
    await request(server)
      .put(`/finance-payments/${pay2Id}/proof`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .attach('file', pdfBytes, 'bukti.pdf')
      .expect(200)

    const downloaded = await request(server)
      .get(`/finance-payments/${pay2Id}/proof`)
      .set('Authorization', tokens.PRINCIPAL)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => callback(null, Buffer.concat(chunks)))
      })
      .expect(200)
    expect(Buffer.compare(downloaded.body as Buffer, pdfBytes)).toBe(0)

    await request(server)
      .post(`/finance-payments/${pay2Id}/void`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ voidReason: 'Staff cannot void' })
      .expect(403)

    const void2Res = await request(server)
      .post(`/finance-payments/${pay2Id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Salah nominal' })
      .expect(200)
    expect(void2Res.body.data.status).toBe('VOIDED')

    await request(server)
      .put(`/finance-payments/${pay2Id}/proof`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .attach('file', pdfBytes, 'bukti.pdf')
      .expect(409)

    const afterVoid2 = await prisma.studentBill.findUniqueOrThrow({
      where: { id: billId },
    })
    expect(afterVoid2.status).toBe('PARTIAL')
    expect(Number(afterVoid2.paidAmount.toString())).toBe(60_000)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.TREASURER)
      .send({
        direction: 'OUTFLOW',
        transactionDate: '2026-12-04',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCategoryId,
        amount: 50_000,
        description: 'Spend SPP cash before void',
        approveImmediately: true,
        confirmOverBudget: true,
      })
      .expect(201)

    const insufficientVoid = await request(server)
      .post(`/finance-payments/${pay1Id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Should fail balance' })
      .expect(409)
    expect(insufficientVoid.body.code).toBe('INSUFFICIENT_BALANCE')

    const cashOutTx = await prisma.cashTransaction.findFirstOrThrow()
    await request(server)
      .post(`/finance-transactions/${cashOutTx.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Restore cash balance' })
      .expect(200)

    await request(server)
      .post('/finance-periods/2026/12/close')
      .set('Authorization', tokens.TREASURER)
      .expect(200)

    const closedPeriodVoid = await request(server)
      .post(`/finance-payments/${pay1Id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Should fail closed period' })
      .expect(409)
    expect(closedPeriodVoid.body.code).toBe('PERIOD_CLOSED')

    await prisma.fiscalPeriod.update({
      where: { year_month: { year: 2026, month: 12 } },
      data: { status: 'OPEN' },
    })

    await request(server)
      .post(`/finance-payments/${pay1Id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Batal total' })
      .expect(200)

    const afterVoid1 = await prisma.studentBill.findUniqueOrThrow({
      where: { id: billId },
    })
    expect(afterVoid1.status).toBe('OPEN')
    expect(Number(afterVoid1.paidAmount.toString())).toBe(0)
  })

  it('handles parallel multi-bill payments with opposite bill order without deadlock and enforces RBAC', async () => {
    const [billARes, billBRes] = await Promise.all([
      request(server)
        .post('/finance-bills')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          payerKind: 'STUDENT',
          payerUserId: STUDENT_1_USER_ID,
          feeTypeId: sppFeeTypeId,
          academicYearId: ACADEMIC_YEAR_ID,
          periodYear: 2026,
          periodMonth: 11,
          issueDate: '2026-12-04',
        })
        .expect(201),
      request(server)
        .post('/finance-bills')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          payerKind: 'STUDENT',
          payerUserId: STUDENT_1_USER_ID,
          feeTypeId: sppFeeTypeId,
          academicYearId: ACADEMIC_YEAR_ID,
          periodYear: 2026,
          periodMonth: 12,
          issueDate: '2026-12-04',
        })
        .expect(201),
    ])

    const billAId = billARes.body.data.id as string
    const itemAId = billARes.body.data.items[0].id as string
    const billBId = billBRes.body.data.id as string
    const itemBId = billBRes.body.data.items[0].id as string

    const [p1, p2] = await Promise.all([
      request(server)
        .post('/finance-payments')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          payerUserId: STUDENT_1_USER_ID,
          paymentDate: '2026-12-04',
          cashAccountId,
          paymentMethod: 'CASH',
          allocations: [
            { billId: billAId, billItemId: itemAId, amount: 50_000 },
            { billId: billBId, billItemId: itemBId, amount: 50_000 },
          ],
        }),
      request(server)
        .post('/finance-payments')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          payerUserId: STUDENT_1_USER_ID,
          paymentDate: '2026-12-04',
          cashAccountId,
          paymentMethod: 'CASH',
          allocations: [
            { billId: billBId, billItemId: itemBId, amount: 50_000 },
            { billId: billAId, billItemId: itemAId, amount: 50_000 },
          ],
        }),
    ])

    expect(p1.status).toBe(201)
    expect(p2.status).toBe(201)

    await request(server)
      .get('/finance-payments')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    const listed = await request(server)
      .get(
        `/finance-payments?payerUserId=${STUDENT_1_USER_ID}&fromDate=2026-12-01&toDate=2026-12-31&cashAccountId=${cashAccountId}&status=POSTED`,
      )
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(listed.body.data).toHaveLength(2)

    const detail = await request(server)
      .get(`/finance-payments/${p1.body.data.id}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(detail.body.data.receiptNumber).toBe(p1.body.data.receiptNumber)
    expect(detail.body.data.allocations).toHaveLength(2)
  })

  it('prevents concurrent savings overdraft with FOR UPDATE lock (1 wins with balanceAfter=20k, 1 rejects 409)', async () => {
    const depRes = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-04',
        cashAccountId,
        amount: 100_000,
        note: 'Setoran awal',
      })
      .expect(201)

    expect(depRes.body.data.slipNumber).toMatch(/^TAB-202612-\d{4}$/)
    expect(depRes.body.data.type).toBe('DEPOSIT')
    expect(depRes.body.data.balanceAfter).toBe(100_000)

    const withdrawPayload = {
      userId: STUDENT_1_USER_ID,
      transactionDate: '2026-12-04',
      cashAccountId,
      amount: 80_000,
      note: 'Tarik paralel',
    }

    const [resA, resB] = await Promise.all([
      request(server)
        .post('/finance-savings/withdraw')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send(withdrawPayload),
      request(server)
        .post('/finance-savings/withdraw')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send(withdrawPayload),
    ])

    const statuses = [resA.status, resB.status].sort((a, b) => a - b)
    expect(statuses).toEqual([201, 409])

    const winner = resA.status === 201 ? resA : resB
    const loser = resA.status === 409 ? resA : resB
    expect(winner.body.data.slipNumber).toMatch(/^TAB-202612-\d{4}$/)
    expect(winner.body.data.type).toBe('WITHDRAWAL')
    expect(winner.body.data.balanceAfter).toBe(20_000)
    expect(['INSUFFICIENT_SAVINGS_BALANCE', 'INSUFFICIENT_BALANCE']).toContain(
      loser.body.code,
    )

    const account = await prisma.studentSavingsAccount.findUniqueOrThrow({
      where: { userId: STUDENT_1_USER_ID },
    })
    expect(Number(account.currentBalance.toString())).toBe(20_000)

    const withdrawalCount = await prisma.studentSavingsTransaction.count({
      where: { savingsAccountId: account.id, type: 'WITHDRAWAL' },
    })
    expect(withdrawalCount).toBe(1)
  })

  it('rejects voiding a savings deposit with 409 INSUFFICIENT_SAVINGS_BALANCE after partial withdrawal and blocks direct journal reversal', async () => {
    const depRes = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-04',
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)
    const depositId = depRes.body.data.id as string
    const depositJournalId = depRes.body.data.journalEntryId as string

    const wdrRes = await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-04',
        cashAccountId,
        amount: 70_000,
      })
      .expect(201)
    const withdrawalJournalId = wdrRes.body.data.journalEntryId as string

    await request(server)
      .post(`/finance-journals/${depositJournalId}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Should block direct savings deposit reversal' })
      .expect(409)

    await request(server)
      .post(`/finance-journals/${withdrawalJournalId}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Should block direct savings withdrawal reversal' })
      .expect(409)

    await request(server)
      .post(`/finance-savings/transactions/${depositId}/void`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ voidReason: 'Staff cannot void savings' })
      .expect(403)

    const rejectedVoid = await request(server)
      .post(`/finance-savings/transactions/${depositId}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Coba void setelah tarik 70k' })
      .expect(409)
    expect(rejectedVoid.body.code).toBe('INSUFFICIENT_SAVINGS_BALANCE')

    const depositRow = await prisma.studentSavingsTransaction.findUniqueOrThrow(
      {
        where: { id: depositId },
      },
    )
    expect(depositRow.status).toBe('POSTED')

    const account = await prisma.studentSavingsAccount.findUniqueOrThrow({
      where: { userId: STUDENT_1_USER_ID },
    })
    expect(Number(account.currentBalance.toString())).toBe(30_000)
  })

  it('rejects out-of-order deposit void with 409 INSUFFICIENT_SAVINGS_BALANCE when intermediate running balance turns negative and rolls back atomically', async () => {
    const dep1Res = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-01',
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)
    const dep1Id = dep1Res.body.data.id as string
    const dep1JournalId = dep1Res.body.data.journalEntryId as string

    const wdr2Res = await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-02',
        cashAccountId,
        amount: 70_000,
      })
      .expect(201)
    const wdr2Id = wdr2Res.body.data.id as string

    const dep3Res = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-03',
        cashAccountId,
        amount: 100_000,
      })
      .expect(201)
    const dep3Id = dep3Res.body.data.id as string

    const rejected = await request(server)
      .post(`/finance-savings/transactions/${dep1Id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Void setoran hari ke-1 setelah tarik hari ke-2' })
      .expect(409)
    expect(rejected.body.code).toBe('INSUFFICIENT_SAVINGS_BALANCE')

    const [dep1Row, wdr2Row, dep3Row, account, dep1Journal, reversalCount] =
      await Promise.all([
        prisma.studentSavingsTransaction.findUniqueOrThrow({
          where: { id: dep1Id },
        }),
        prisma.studentSavingsTransaction.findUniqueOrThrow({
          where: { id: wdr2Id },
        }),
        prisma.studentSavingsTransaction.findUniqueOrThrow({
          where: { id: dep3Id },
        }),
        prisma.studentSavingsAccount.findUniqueOrThrow({
          where: { userId: STUDENT_1_USER_ID },
        }),
        prisma.journalEntry.findUniqueOrThrow({
          where: { id: dep1JournalId },
        }),
        prisma.journalEntry.count({
          where: { reversesEntryId: dep1JournalId },
        }),
      ])

    expect(dep1Row.status).toBe('POSTED')
    expect(dep1Row.voidReason).toBeNull()
    expect(Number(wdr2Row.balanceAfter.toString())).toBe(30_000)
    expect(Number(dep3Row.balanceAfter.toString())).toBe(130_000)
    expect(Number(account.currentBalance.toString())).toBe(130_000)
    expect(dep1Journal.status).toBe('POSTED')
    expect(dep1Journal.reversedByEntryId).toBeNull()
    expect(reversalCount).toBe(0)
  })

  it('keeps ledger balance(2101) === SUM(StudentSavingsAccount.currentBalance) across opening balances, deposits, withdrawals, voided withdrawals, recalculates balanceAfter, and enforces RBAC', async () => {
    await request(server)
      .get('/finance-savings')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    const open1Res = await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-01',
        cashAccountId,
        amount: 100_000,
        isOpeningBalance: true,
        note: 'Saldo awal Excel',
      })
      .expect(201)
    expect(open1Res.body.data.type).toBe('OPENING_BALANCE')

    const openJournal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: open1Res.body.data.journalEntryId as string },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(openJournal.sourceType).toBe('OPENING_BALANCE')
    expect(openJournal.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: cashCoaId,
          fundId: tabunganFundId,
        }),
        expect.objectContaining({
          accountId: coa2101Id,
          fundId: tabunganFundId,
        }),
      ]),
    )

    await request(server)
      .post(`/finance-journals/${openJournal.id}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({
        reason: 'Should block direct reversal of savings opening balance',
      })
      .expect(409)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-02',
        cashAccountId,
        amount: 50_000,
      })
      .expect(201)

    const wdr1Res = await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-03',
        cashAccountId,
        amount: 40_000,
      })
      .expect(201)

    const wdr2Res = await request(server)
      .post('/finance-savings/withdraw')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_1_USER_ID,
        transactionDate: '2026-12-04',
        cashAccountId,
        amount: 20_000,
      })
      .expect(201)
    expect(wdr2Res.body.data.balanceAfter).toBe(90_000)

    await request(server)
      .post('/finance-savings/deposit')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        userId: STUDENT_2_USER_ID,
        transactionDate: '2026-12-04',
        cashAccountId,
        amount: 200_000,
      })
      .expect(201)

    const voidWdr1 = await request(server)
      .post(`/finance-savings/transactions/${wdr1Res.body.data.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Salah tarik' })
      .expect(200)
    expect(voidWdr1.body.data.status).toBe('VOIDED')

    await request(server)
      .post(`/finance-savings/transactions/${wdr1Res.body.data.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Double void' })
      .expect(409)

    const updatedWdr2 =
      await prisma.studentSavingsTransaction.findUniqueOrThrow({
        where: { id: wdr2Res.body.data.id as string },
      })
    expect(Number(updatedWdr2.balanceAfter.toString())).toBe(130_000)

    const accountsRes = await request(server)
      .get('/finance-savings?sortBy=currentBalance&sortOrder=desc')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)

    expect(accountsRes.body.data).toHaveLength(2)
    expect(accountsRes.body.data[0]).toMatchObject({
      userId: STUDENT_2_USER_ID,
      studentNis: '241002',
      studentName: 'Santri Kedua',
      currentBalance: 200_000,
    })
    expect(accountsRes.body.data[1]).toMatchObject({
      userId: STUDENT_1_USER_ID,
      studentNis: '241001',
      studentName: 'Santri Pertama',
      currentBalance: 130_000,
    })
    expect(accountsRes.body.meta.totalSavingsLiability).toBe(330_000)

    const filteredRes = await request(server)
      .get('/finance-savings?search=Kedua')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(filteredRes.body.data).toHaveLength(1)
    expect(filteredRes.body.data[0].userId).toBe(STUDENT_2_USER_ID)
    expect(filteredRes.body.meta.totalSavingsLiability).toBe(330_000)

    const emptyCoa = await prisma.account.create({
      data: {
        code: '1199',
        name: 'Bank Kosong E2E',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        isPosting: true,
        isSystem: false,
        isActive: true,
      },
    })
    const emptyCash = await prisma.cashAccount.create({
      data: {
        code: 'BANK_KOSONG_E2E',
        name: 'Bank Kosong E2E',
        type: 'BANK',
        coaAccountId: emptyCoa.id,
        isDefault: false,
        isActive: true,
      },
    })

    try {
      const cashShortRes = await request(server)
        .post('/finance-savings/withdraw')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          userId: STUDENT_1_USER_ID,
          transactionDate: '2026-12-04',
          cashAccountId: emptyCash.id,
          amount: 10_000,
        })
        .expect(409)
      expect(cashShortRes.body.code).toBe('INSUFFICIENT_BALANCE')
    } finally {
      await prisma.cashAccount.delete({ where: { id: emptyCash.id } })
      await prisma.account.delete({ where: { id: emptyCoa.id } })
    }

    const historyRes = await request(server)
      .get(
        `/finance-savings/${STUDENT_1_USER_ID}/transactions?sortBy=transactionDate&sortOrder=asc`,
      )
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(historyRes.body.data).toHaveLength(4)
    expect(historyRes.body.data[3].balanceAfter).toBe(130_000)

    const [sumRows, ledgerRows] = await Promise.all([
      prisma.$queryRaw<{ total: string }[]>`
        SELECT COALESCE(SUM(current_balance), 0)::text AS total
        FROM student_savings_accounts
      `,
      prisma.$queryRaw<{ balance: string }[]>`
        SELECT COALESCE(SUM(jl.credit - jl.debit), 0)::text AS balance
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ${coa2101Id}::uuid
          AND je.status IN ('POSTED', 'REVERSED')
      `,
    ])

    expect(Number(sumRows[0]?.total ?? '0')).toBe(330_000)
    expect(Number(ledgerRows[0]?.balance ?? '0')).toBe(330_000)
  })
})
