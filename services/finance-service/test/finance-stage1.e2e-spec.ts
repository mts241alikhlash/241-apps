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
import { ISchoolProfilePort } from '../src/platform/school-profile/school-profile.port.js'

const ACTOR_IDS = {
  OPERATOR: '11111111-1111-4111-8111-111111111101',
  FINANCE_STAFF: '11111111-1111-4111-8111-111111111102',
  TREASURER: '11111111-1111-4111-8111-111111111103',
  PRINCIPAL: '11111111-1111-4111-8111-111111111104',
  SUPER_ADMIN: '11111111-1111-4111-8111-111111111105',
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
  SUPER_ADMIN: {
    userId: ACTOR_IDS.SUPER_ADMIN,
    identifier: 'super-admin',
    sessionId: '55555555-5555-4555-8555-555555555505',
    roles: ['SUPER_ADMIN'],
    permissions: [],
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

describe('Finance Stage 1 Full HTTP & Accounting Lifecycle (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let tokens: Record<ActorRole, string>
  const storedProofs = new Map<string, { buffer: Buffer; mimeType: string }>()
  const auditCreate = vi.fn().mockResolvedValue(undefined)

  let cashAccountId: string
  let cashCoaId: string
  let receivableSppId: string
  let sppFundId: string
  let ujianFundId: string
  let tabunganFundId: string
  let sppInflowCatId: string
  let sppOutflowCatId: string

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

    const cashAccount = await prisma.cashAccount.findUniqueOrThrow({
      where: { code: 'KAS_TUNAI' },
    })
    const receivableSpp = await prisma.account.findUniqueOrThrow({
      where: { code: '1201' },
    })
    const sppFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'SPP' },
    })
    const ujianFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'UJIAN' },
    })
    const tabunganFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'TABUNGAN' },
    })
    const sppInflow = await prisma.transactionCategory.findUniqueOrThrow({
      where: { fundId_code: { fundId: sppFund.id, code: 'UANG_SPP' } },
    })
    const sppOutflow = await prisma.transactionCategory.findUniqueOrThrow({
      where: {
        fundId_code: { fundId: sppFund.id, code: 'TRANSPORT_PERJALANAN' },
      },
    })

    cashAccountId = cashAccount.id
    cashCoaId = cashAccount.coaAccountId
    receivableSppId = receivableSpp.id
    sppFundId = sppFund.id
    ujianFundId = ujianFund.id
    tabunganFundId = tabunganFund.id
    sppInflowCatId = sppInflow.id
    sppOutflowCatId = sppOutflow.id

    const jwt = new JwtService({ secret: process.env.JWT_SECRET })
    tokens = {
      OPERATOR: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OPERATOR, type: 'access' })}`,
      FINANCE_STAFF: `Bearer ${jwt.sign({ sub: ACTOR_IDS.FINANCE_STAFF, type: 'access' })}`,
      TREASURER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TREASURER, type: 'access' })}`,
      PRINCIPAL: `Bearer ${jwt.sign({ sub: ACTOR_IDS.PRINCIPAL, type: 'access' })}`,
      SUPER_ADMIN: `Bearer ${jwt.sign({ sub: ACTOR_IDS.SUPER_ADMIN, type: 'access' })}`,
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
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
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
    await prisma.cashAccount.deleteMany({
      where: { code: { not: 'KAS_TUNAI' } },
    })
    await prisma.account.deleteMany({
      where: { isSystem: false },
    })
  })

  afterAll(async () => {
    if (app) await app.close()
    if (prisma) await prisma.$disconnect()
  })

  it('enforces EXPLICIT_ONLY and per-role RBAC permissions across OPERATOR, FINANCE_STAFF, TREASURER, PRINCIPAL, and SUPER_ADMIN', async () => {
    await request(server)
      .get('/finance-reports/cashbook')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.OPERATOR)
      .expect(403)

    await request(server)
      .get('/finance-dashboard')
      .set('Authorization', tokens.SUPER_ADMIN)
      .expect(200)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        direction: 'INFLOW',
        transactionDate: '2026-12-02',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppInflowCatId,
        amount: 100000,
        description: 'Principal mutation attempt',
      })
      .expect(403)

    await request(server)
      .post('/finance-journals')
      .set('Authorization', tokens.PRINCIPAL)
      .send({
        entryDate: '2026-12-02',
        description: 'Principal journal attempt',
        lines: [
          { accountId: cashCoaId, fundId: sppFundId, debit: 1000, credit: 0 },
          { accountId: receivableSppId, debit: 0, credit: 1000 },
        ],
      })
      .expect(403)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: '2026-12-02',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 100000,
        description: 'Staff self-approve attempt',
        approveImmediately: true,
      })
      .expect(403)

    const staffDraft = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: '2026-12-02',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 100000,
        description: 'Staff submit outflow',
      })
      .expect(201)

    const txId = (staffDraft.body as { data: { id: string } }).data.id

    await request(server)
      .post(`/finance-transactions/${txId}/submit`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    await request(server)
      .post(`/finance-transactions/${txId}/approve`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(403)

    const principalReportCases = [
      {
        type: 'cashbook',
        query: `fromDate=2026-12-01&toDate=2026-12-31&cashAccountId=${cashAccountId}`,
      },
      {
        type: 'fund-cashbook',
        query: `fromDate=2026-12-01&toDate=2026-12-31&fundId=${sppFundId}`,
      },
      {
        type: 'general-ledger',
        query: `fromDate=2026-12-01&toDate=2026-12-31&accountId=${cashCoaId}`,
      },
      {
        type: 'trial-balance',
        query: 'fromDate=2026-12-01&asOfDate=2026-12-31',
      },
      {
        type: 'activity',
        query: 'fromDate=2026-12-01&toDate=2026-12-31',
      },
      {
        type: 'balance-sheet',
        query: 'asOfDate=2026-12-31',
      },
      {
        type: 'cash-flow',
        query: `fromDate=2026-12-01&toDate=2026-12-31&fundId=${sppFundId}`,
      },
    ]

    for (const reportCase of principalReportCases) {
      await request(server)
        .get(`/finance-reports/${reportCase.type}?${reportCase.query}`)
        .set('Authorization', tokens.PRINCIPAL)
        .expect(200)

      const principalExport = await request(server)
        .get(
          `/finance-reports/${reportCase.type}/export?format=xlsx&${reportCase.query}`,
        )
        .set('Authorization', tokens.PRINCIPAL)
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = []
          res.on('data', (chunk: Buffer) => chunks.push(chunk))
          res.on('end', () => callback(null, Buffer.concat(chunks)))
        })
        .expect(200)
      expect(
        (principalExport.body as Buffer).subarray(0, 2).toString('utf8'),
      ).toBe('PK')
    }
  })

  it('auto-allocates 1102 under 1100 for new CashAccount, rejects invalid/duplicate COA, and detects COA parent cycles', async () => {
    const createdBank = await request(server)
      .post('/finance-cash-accounts')
      .set('Authorization', tokens.TREASURER)
      .send({
        code: 'BANK_BSI',
        name: 'Bank BSI Operasional',
        type: 'BANK',
        bankName: 'Bank Syariah Indonesia',
        accountNumber: '700123456',
      })
      .expect(201)

    const bankCoaId = (createdBank.body as { data: { coaAccountId: string } })
      .data.coaAccountId
    const allocatedCoa = await prisma.account.findUniqueOrThrow({
      where: { id: bankCoaId },
    })
    const header1100 = await prisma.account.findUniqueOrThrow({
      where: { code: '1100' },
    })
    expect(allocatedCoa.code).toBe('1102')
    expect(allocatedCoa.parentId).toBe(header1100.id)

    await request(server)
      .post('/finance-cash-accounts')
      .set('Authorization', tokens.TREASURER)
      .send({
        code: 'KAS_BAD_COA',
        name: 'Kas Non 11xx',
        type: 'CASH',
        coaAccountId: receivableSppId,
      })
      .expect(400)

    await request(server)
      .post('/finance-cash-accounts')
      .set('Authorization', tokens.TREASURER)
      .send({
        code: 'KAS_DUP_COA',
        name: 'Kas Duplicate COA',
        type: 'CASH',
        coaAccountId: cashCoaId,
      })
      .expect(409)

    const h1Res = await request(server)
      .post('/finance-accounts')
      .set('Authorization', tokens.TREASURER)
      .send({
        code: '1900',
        name: 'Header Aset Uji 1',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        isPosting: false,
      })
      .expect(201)
    const h1Id = (h1Res.body as { data: { id: string } }).data.id

    const h2Res = await request(server)
      .post('/finance-accounts')
      .set('Authorization', tokens.TREASURER)
      .send({
        code: '1901',
        name: 'Header Aset Uji 2',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        parentId: h1Id,
        isPosting: false,
      })
      .expect(201)
    const h2Id = (h2Res.body as { data: { id: string } }).data.id

    await request(server)
      .patch(`/finance-accounts/${h1Id}`)
      .set('Authorization', tokens.TREASURER)
      .send({ parentId: h2Id })
      .expect(400)
  })

  it('executes full Stage 1 accounting cycle over HTTP and verifies balanced ISAK 35 Balance Sheet & Activity Report', async () => {
    const savingsOpening = await request(server)
      .post('/finance-journals/opening-balance')
      .set('Authorization', tokens.TREASURER)
      .send({
        entryDate: '2026-12-01',
        description: 'Saldo awal tabungan ditolak',
        lines: [
          {
            accountId: cashCoaId,
            fundId: tabunganFundId,
            debit: 500000,
            credit: 0,
          },
        ],
      })
      .expect(409)
    expect((savingsOpening.body as { code: string }).code).toBe(
      'SAVINGS_OPENING_USE_SUBLEDGER',
    )

    await request(server)
      .post('/finance-journals/opening-balance')
      .set('Authorization', tokens.TREASURER)
      .send({
        entryDate: '2026-12-01',
        description: 'Saldo Awal Desember',
        lines: [
          {
            accountId: cashCoaId,
            fundId: sppFundId,
            debit: 1000000,
            credit: 0,
          },
        ],
      })
      .expect(201)

    await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'INFLOW',
        transactionDate: '2026-12-02',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppInflowCatId,
        amount: 500000,
        description: 'Penerimaan SPP Desember',
      })
      .expect(201)

    const overPoolOutflow = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: '2026-12-03',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 2000000,
        description: 'Pengeluaran melebihi saldo',
        submitImmediately: true,
      })
      .expect(201)
    const overPoolId = (overPoolOutflow.body as { data: { id: string } }).data
      .id

    const insufficientRes = await request(server)
      .post(`/finance-transactions/${overPoolId}/approve`)
      .set('Authorization', tokens.TREASURER)
      .send({ confirmOverBudget: false })
      .expect(409)
    expect((insufficientRes.body as { code: string }).code).toBe(
      'INSUFFICIENT_BALANCE',
    )

    await request(server)
      .post(`/finance-transactions/${overPoolId}/reject`)
      .set('Authorization', tokens.TREASURER)
      .send({ rejectionReason: 'Saldo tidak mencukupi' })
      .expect(200)

    const validOutflow = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'OUTFLOW',
        transactionDate: '2026-12-04',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppOutflowCatId,
        amount: 300000,
        description: 'Transport Rapat KKM',
      })
      .expect(201)
    const validOutflowId = (validOutflow.body as { data: { id: string } }).data
      .id

    const exeReject = await request(server)
      .put(`/finance-transactions/${validOutflowId}/proof`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .attach('file', Buffer.from('MZ\x90\x00not-a-pdf'), 'malicious.exe')
      .expect(400)
    expect((exeReject.body as { code: string }).code).toBe('INVALID_PROOF_FILE')

    const pdfBytes = Buffer.from(
      '%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n',
    )
    const uploadedProof = await request(server)
      .put(`/finance-transactions/${validOutflowId}/proof`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .attach('file', pdfBytes, 'nota-rapat.pdf')
      .expect(200)
    expect(
      (uploadedProof.body as { data: { proofFileId: string | null } }).data
        .proofFileId,
    ).toBeTruthy()

    const downloadedProof = await request(server)
      .get(`/finance-transactions/${validOutflowId}/proof`)
      .set('Authorization', tokens.PRINCIPAL)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => callback(null, Buffer.concat(chunks)))
      })
      .expect(200)
    expect(downloadedProof.headers['content-disposition']).toContain(
      'attachment;',
    )
    expect(downloadedProof.headers['x-content-type-options']).toBe('nosniff')
    expect(downloadedProof.headers['cache-control']).toBe('no-store')
    expect(Buffer.compare(downloadedProof.body as Buffer, pdfBytes)).toBe(0)

    await request(server)
      .post(`/finance-transactions/${validOutflowId}/submit`)
      .set('Authorization', tokens.FINANCE_STAFF)
      .expect(200)

    await request(server)
      .post(`/finance-transactions/${validOutflowId}/approve`)
      .set('Authorization', tokens.TREASURER)
      .send({ confirmOverBudget: false })
      .expect(200)

    await request(server)
      .post('/finance-fund-transfers')
      .set('Authorization', tokens.TREASURER)
      .send({
        transferDate: '2026-12-05',
        cashAccountId,
        fromFundId: sppFundId,
        toFundId: ujianFundId,
        amount: 400000,
        description: 'Subsidi Ujian Semester',
      })
      .expect(201)

    const voidTarget = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'INFLOW',
        transactionDate: '2026-12-06',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppInflowCatId,
        amount: 250000,
        description: 'Salah catat SPP',
      })
      .expect(201)
    const voidTargetId = (voidTarget.body as { data: { id: string } }).data.id

    await request(server)
      .post(`/finance-transactions/${voidTargetId}/void`)
      .set('Authorization', tokens.TREASURER)
      .send({ voidReason: 'Salah nominal input', reversalDate: '2026-12-06' })
      .expect(200)

    const closedPeriod = await request(server)
      .post('/finance-periods/2026/12/close')
      .set('Authorization', tokens.TREASURER)
      .expect(200)
    expect(
      (closedPeriod.body as { data: { status: string } }).data.status,
    ).toBe('CLOSED')

    const closedPost = await request(server)
      .post('/finance-transactions')
      .set('Authorization', tokens.FINANCE_STAFF)
      .send({
        direction: 'INFLOW',
        transactionDate: '2026-12-10',
        cashAccountId,
        fundId: sppFundId,
        categoryId: sppInflowCatId,
        amount: 50000,
        description: 'Transaksi setelah tutup buku',
      })
      .expect(409)
    expect((closedPost.body as { code: string }).code).toBe('PERIOD_CLOSED')

    const reopenedPeriod = await request(server)
      .post('/finance-periods/2026/12/reopen')
      .set('Authorization', tokens.TREASURER)
      .send({ reopenReason: 'Rekonsiliasi penutup' })
      .expect(200)
    expect(
      (reopenedPeriod.body as { data: { status: string } }).data.status,
    ).toBe('OPEN')

    const bsRes = await request(server)
      .get('/finance-reports/balance-sheet?asOfDate=2026-12-31')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    const bs = (
      bsRes.body as {
        data: {
          isBalanced: boolean
          totals: {
            assets: { unrestricted: number; restricted: number; total: number }
            liabilities: {
              unrestricted: number
              restricted: number
              total: number
            }
            netAssets: {
              unrestricted: number
              restricted: number
              total: number
            }
          }
        }
      }
    ).data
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
    expect(bs.totals.assets.unrestricted).toBe(800000)
    expect(bs.totals.assets.restricted).toBe(400000)
    expect(bs.totals.assets.total).toBe(1200000)

    const actRes = await request(server)
      .get('/finance-reports/activity?fromDate=2026-12-01&toDate=2026-12-31')
      .set('Authorization', tokens.PRINCIPAL)
      .expect(200)
    const act = (
      actRes.body as {
        data: {
          surplusDeficit: {
            unrestricted: number
            restricted: number
            total: number
          }
          netAssetReclassification: {
            unrestricted: number
            restricted: number
            total: number
          }
          endingNetAssets: {
            unrestricted: number
            restricted: number
            total: number
          }
        }
      }
    ).data
    expect(act.surplusDeficit).toEqual({
      unrestricted: 200000,
      restricted: 0,
      total: 200000,
    })
    expect(act.netAssetReclassification).toEqual({
      unrestricted: -400000,
      restricted: 400000,
      total: 0,
    })
    expect(act.endingNetAssets).toEqual(bs.totals.netAssets)
  })
})
