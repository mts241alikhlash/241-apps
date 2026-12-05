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
  IAdmissionLookupPort,
  type AdmissionApplicationRef,
} from '../src/platform/admission-lookup/admission-lookup.port.js'
import { ISchoolProfilePort } from '../src/platform/school-profile/school-profile.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
} from '../src/platform/student-lookup/student-lookup.port.js'

const ACTOR_IDS = {
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
  OPERATOR: '11111111-1111-4111-8111-111111111101',
} as const

type ActorRole = keyof typeof ACTOR_IDS

const STUDENT_1_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const STUDENT_2_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02'
const STUDENT_3_USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03'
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
    fullName: 'Santri Beasiswa',
  },
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee03',
    userId: STUDENT_3_USER_ID,
    nis: '241003',
    nisn: '0000000003',
    status: 'ACTIVE',
    gradeId: GRADE_7_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Ketiga',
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
      'finance-fee-configs.read',
      'finance-bills.read',
      'finance-bills.create',
      'finance-journals.read',
    ],
  },
  TREASURER: {
    userId: ACTOR_IDS.TREASURER,
    identifier: 'bendahara',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TREASURER'],
    permissions: [
      'finance-fee-configs.read',
      'finance-fee-configs.manage',
      'finance-bills.read',
      'finance-bills.create',
      'finance-bills.adjust',
      'finance-bills.void',
      'finance-journals.read',
      'finance-journals.manage',
    ],
  },
  PRINCIPAL: {
    userId: ACTOR_IDS.PRINCIPAL,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['PRINCIPAL'],
    permissions: ['finance-bills.read', 'finance-journals.read'],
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

describe('Finance Stage 2 Billing & Concessions Lifecycle (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>
  const auditCreate = vi.fn().mockResolvedValue(undefined)

  let sppFeeTypeId: string
  let ppdbPackageId: string
  let ppdbGedungFeeTypeId: string
  let coa1201Id: string
  let coa1202Id: string
  let coa3101Id: string
  let coa3201Id: string
  let coa4101Id: string
  let coa4102Id: string
  let coa4901Id: string
  let coa5107Id: string
  let sppFundId: string
  let ppdbFundId: string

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
      sppFeeType,
      ppdbPkg,
      ppdbGedung,
      c1201,
      c1202,
      c3101,
      c3201,
      c4101,
      c4102,
      c4901,
      c5107,
      sppFund,
      ppdbFund,
    ] = await Promise.all([
      prisma.feeType.findUniqueOrThrow({ where: { code: 'SPP_BULANAN' } }),
      prisma.feePackage.findUniqueOrThrow({
        where: { code: 'PAKET_PPDB_DAFTAR_ULANG' },
      }),
      prisma.feeType.findUniqueOrThrow({ where: { code: 'PPDB_GEDUNG' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1201' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '1202' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '3101' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '3201' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4101' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4102' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '4901' } }),
      prisma.account.findUniqueOrThrow({ where: { code: '5107' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'SPP' } }),
      prisma.fund.findUniqueOrThrow({ where: { code: 'PPDB' } }),
    ])

    sppFeeTypeId = sppFeeType.id
    ppdbPackageId = ppdbPkg.id
    ppdbGedungFeeTypeId = ppdbGedung.id
    coa1201Id = c1201.id
    coa1202Id = c1202.id
    coa3101Id = c3101.id
    coa3201Id = c3201.id
    coa4101Id = c4101.id
    coa4102Id = c4102.id
    coa4901Id = c4901.id
    coa5107Id = c5107.id
    sppFundId = sppFund.id
    ppdbFundId = ppdbFund.id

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
        searchStudents: vi.fn((query?: { gradeId?: string }) =>
          Promise.resolve(
            query?.gradeId
              ? STUB_STUDENTS.filter((s) => s.gradeId === query.gradeId)
              : STUB_STUDENTS,
          ),
        ),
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
    auditCreate.mockClear()
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "student_payment_allocations",
        "student_payments",
        "student_bill_adjustments",
        "student_bill_items",
        "student_bills",
        "student_fee_concessions",
        "cash_transactions",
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

  it('issues PPDB package bill for an APPLICANT with 3 items and balanced BILL_ISSUE journal (Dr 1202 / Cr 4102 per category)', async () => {
    const res = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feePackageId: ppdbPackageId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-04',
        dueDate: null,
        note: 'Cicilan PPDB 4 semester',
      })
      .expect(201)

    const bill = res.body.data as {
      id: string
      billNumber: string
      payerKind: string
      maxInstallmentSemesters: number
      dueDate: string | null
      totalAmount: number
      issueJournalEntryId: string
      items: {
        feeTypeId: string
        categoryId: string
        amount: number
      }[]
    }

    expect(bill.billNumber).toMatch(/^INV-202612-\d{4}$/)
    expect(bill.payerKind).toBe('APPLICANT')
    expect(bill.maxInstallmentSemesters).toBe(4)
    expect(bill.dueDate).toBeNull()
    expect(bill.totalAmount).toBe(1_500_000)
    expect(bill.items).toHaveLength(3)
    expect(bill.items.map((i) => i.amount)).toEqual([900_000, 400_000, 200_000])

    const journal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: bill.issueJournalEntryId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(journal.sourceType).toBe('BILL_ISSUE')
    expect(journal.lines).toHaveLength(6)
    const debitSum = journal.lines.reduce(
      (sum, l) => sum + Number(l.debit.toString()),
      0,
    )
    const creditSum = journal.lines.reduce(
      (sum, l) => sum + Number(l.credit.toString()),
      0,
    )
    expect(debitSum).toBe(1_500_000)
    expect(creditSum).toBe(1_500_000)
    const creditLines = journal.lines.filter(
      (l) => Number(l.credit.toString()) > 0,
    )
    expect(creditLines.every((l) => l.accountId === coa4102Id)).toBe(true)
    expect(creditLines.every((l) => l.fundId === ppdbFundId)).toBe(true)
    expect(new Set(creditLines.map((l) => l.categoryId)).size).toBe(3)
    const debitLines = journal.lines.filter(
      (l) => Number(l.debit.toString()) > 0,
    )
    expect(debitLines.every((l) => l.accountId === coa1202Id)).toBe(true)
    expect(debitLines.every((l) => l.fundId === ppdbFundId)).toBe(true)
  })

  it('runs bulk-spp idempotently, auto-applies 100% StudentFeeConcession as WAIVED + BILL_WAIVER, handles parallel bulk-spp safely, and allows reissue after void', async () => {
    await request(server)
      .post('/finance-fee-configs/concessions')
      .set('Authorization', tokens.TREASURER)
      .send({
        userId: STUDENT_2_USER_ID,
        feeTypeId: sppFeeTypeId,
        discountType: 'PERCENTAGE',
        discountValue: 100,
        effectiveFrom: '2026-12-01',
        effectiveTo: null,
        reason: 'Anak Guru / Beasiswa 100%',
      })
      .expect(201)

    const [parallelA, parallelB] = await Promise.all([
      request(server)
        .post('/finance-bills/bulk-spp')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          feeTypeId: sppFeeTypeId,
          academicYearId: ACADEMIC_YEAR_ID,
          gradeId: GRADE_7_ID,
          periodYear: 2026,
          periodMonth: 12,
          issueDate: '2026-12-04',
        })
        .expect(201),
      request(server)
        .post('/finance-bills/bulk-spp')
        .set('Authorization', tokens.FINANCE_STAFF)
        .send({
          feeTypeId: sppFeeTypeId,
          academicYearId: ACADEMIC_YEAR_ID,
          gradeId: GRADE_7_ID,
          periodYear: 2026,
          periodMonth: 12,
          issueDate: '2026-12-04',
        })
        .expect(201),
    ])

    expect(
      parallelA.body.data.createdCount + parallelB.body.data.createdCount,
    ).toBe(3)
    expect(
      parallelA.body.data.skippedCount + parallelB.body.data.skippedCount,
    ).toBe(3)

    const run2 = await request(server)
      .post('/finance-bills/bulk-spp')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        gradeId: GRADE_7_ID,
        periodYear: 2026,
        periodMonth: 12,
        issueDate: '2026-12-04',
      })
      .expect(201)

    expect(run2.body.data).toMatchObject({
      createdCount: 0,
      skippedCount: 3,
      bills: [],
    })

    const waivedBill = await prisma.studentBill.findFirstOrThrow({
      where: { payerUserId: STUDENT_2_USER_ID },
      include: { adjustments: true },
    })
    expect(waivedBill.status).toBe('WAIVED')
    expect(Number(waivedBill.totalAmount.toString())).toBe(150_000)
    expect(Number(waivedBill.waivedAmount.toString())).toBe(150_000)
    expect(waivedBill.adjustments).toHaveLength(1)

    const waiverJournal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: waivedBill.adjustments[0].journalEntryId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(waiverJournal.sourceType).toBe('BILL_WAIVER')
    expect(waiverJournal.lines[0]?.accountId).toBe(coa4901Id)
    expect(waiverJournal.lines[1]?.accountId).toBe(coa1201Id)

    const netReceivableSpp = await prisma.journalLine.aggregate({
      where: { accountId: coa1201Id },
      _sum: { debit: true, credit: true },
    })
    expect(
      Number(netReceivableSpp._sum.debit?.toString() ?? '0') -
        Number(netReceivableSpp._sum.credit?.toString() ?? '0'),
    ).toBe(300_000)

    const openBill = await prisma.studentBill.findFirstOrThrow({
      where: { payerUserId: STUDENT_1_USER_ID },
    })
    await request(server)
      .post(`/finance-bills/${openBill.id}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Revisi tarif SPP' })
      .expect(200)

    const reissue = await request(server)
      .post('/finance-bills/bulk-spp')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        gradeId: GRADE_7_ID,
        periodYear: 2026,
        periodMonth: 12,
        issueDate: '2026-12-04',
      })
      .expect(201)

    expect(reissue.body.data).toMatchObject({
      createdCount: 1,
      skippedCount: 2,
    })
  })

  it('issues isOpeningBalance bills crediting 3101 (UNRESTRICTED) or 3201 (RESTRICTED) without touching 410x revenue', async () => {
    const sppOpening = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_1_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-01',
        dueDate: '2026-11-10',
        isOpeningBalance: true,
        amount: 300_000,
        note: 'Tunggakan Excel sebelum cutover',
      })
      .expect(201)

    const ppdbOpening = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.TREASURER)
      .send({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feeTypeId: ppdbGedungFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-01',
        dueDate: null,
        isOpeningBalance: true,
        amount: 450_000,
      })
      .expect(201)

    const sppJournal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: sppOpening.body.data.issueJournalEntryId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(sppJournal.sourceType).toBe('OPENING_BALANCE')
    expect(sppJournal.lines[0]?.accountId).toBe(coa1201Id)
    expect(sppJournal.lines[1]?.accountId).toBe(coa3101Id)
    expect(sppJournal.lines[1]?.fundId).toBe(sppFundId)

    const ppdbJournal = await prisma.journalEntry.findUniqueOrThrow({
      where: { id: ppdbOpening.body.data.issueJournalEntryId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(ppdbJournal.sourceType).toBe('OPENING_BALANCE')
    expect(ppdbJournal.lines[0]?.accountId).toBe(coa1202Id)
    expect(ppdbJournal.lines[1]?.accountId).toBe(coa3201Id)
    expect(ppdbJournal.lines[1]?.fundId).toBe(ppdbFundId)

    const revenueLinesCount = await prisma.journalLine.count({
      where: { accountId: { in: [coa4101Id, coa4102Id] } },
    })
    expect(revenueLinesCount).toBe(0)

    await request(server)
      .post(
        `/finance-journals/${sppOpening.body.data.issueJournalEntryId}/reverse`,
      )
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Try direct reverse on opening bill' })
      .expect(409)
  })

  it('supports WAIVER/WRITEOFF adjustments, blocks void when paidAmount > 0 (409), blocks direct journal reversal, and enforces permissions', async () => {
    const created = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_1_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        issueDate: '2026-12-04',
        dueDate: '2026-12-01',
      })
      .expect(201)

    const billId = created.body.data.id as string
    const itemId = created.body.data.items[0].id as string
    const issueJournalId = created.body.data.issueJournalEntryId as string

    await request(server)
      .post(`/finance-bills/${billId}/adjust`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({ kind: 'WAIVER', itemId, amount: 50_000, reason: 'Unauthorized' })
      .expect(403)

    await request(server)
      .post(`/finance-journals/${issueJournalId}/reverse`)
      .set('Authorization', tokens.TREASURER)
      .send({ reason: 'Try direct reverse' })
      .expect(409)

    const waivedRes = await request(server)
      .post(`/finance-bills/${billId}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({ kind: 'WAIVER', itemId, amount: 50_000, reason: 'Diskon' })
      .expect(200)
    expect(waivedRes.body.data.waivedAmount).toBe(50_000)
    expect(waivedRes.body.data.remainingAmount).toBe(100_000)

    const listOverdueBeforeWriteOff = await request(server)
      .get('/finance-bills?overdueOnly=true&sortBy=issueDate&sortOrder=desc')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(listOverdueBeforeWriteOff.body.data).toHaveLength(1)
    expect(listOverdueBeforeWriteOff.body.data[0].id).toBe(billId)

    const writtenOffRes = await request(server)
      .post(`/finance-bills/${billId}/adjust`)
      .set('Authorization', tokens.TREASURER)
      .send({
        kind: 'WRITEOFF',
        itemId,
        amount: 100_000,
        reason: 'Piutang macet',
      })
      .expect(200)
    expect(writtenOffRes.body.data.status).toBe('WRITTEN_OFF')
    expect(writtenOffRes.body.data.writtenOffAmount).toBe(100_000)
    expect(writtenOffRes.body.data.remainingAmount).toBe(0)

    const detailRes = await request(server)
      .get(`/finance-bills/${billId}`)
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(detailRes.body.data.adjustments).toHaveLength(2)

    const writeoffJournal = await prisma.journalEntry.findFirstOrThrow({
      where: { sourceType: 'BILL_WRITEOFF', sourceId: billId },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(writeoffJournal.lines[0]?.accountId).toBe(coa5107Id)
    expect(writeoffJournal.lines[1]?.accountId).toBe(coa1201Id)

    const listOverdueAfterWriteOff = await request(server)
      .get('/finance-bills?overdueOnly=true&sortBy=issueDate&sortOrder=desc')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(listOverdueAfterWriteOff.body.data).toHaveLength(0)

    const listAll = await request(server)
      .get('/finance-bills?overdueOnly=false&sortBy=issueDate&sortOrder=desc')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    expect(listAll.body.data).toHaveLength(1)

    await request(server)
      .post(`/finance-bills/${billId}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Batalkan semua adjustment + terbit' })
      .expect(200)

    const reversedEntries = await prisma.journalEntry.findMany({
      where: { status: 'REVERSED' },
    })
    expect(reversedEntries).toHaveLength(3)

    const paidBillRes = await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_3_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        periodYear: 2026,
        periodMonth: 11,
        issueDate: '2026-12-04',
      })
      .expect(201)

    await request(server)
      .post('/finance-bills')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_3_USER_ID,
        feeTypeId: sppFeeTypeId,
        academicYearId: ACADEMIC_YEAR_ID,
        periodYear: 2026,
        periodMonth: 11,
        issueDate: '2026-12-04',
      })
      .expect(409)
    const paidBillId = paidBillRes.body.data.id as string
    await prisma.studentBill.update({
      where: { id: paidBillId },
      data: { paidAmount: '50000.00', status: 'PARTIAL' },
    })

    const voidPaidRes = await request(server)
      .post(`/finance-bills/${paidBillId}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Should fail' })
      .expect(409)
    expect(voidPaidRes.body.code).toBe('BILL_HAS_PAYMENTS')
  })
})
