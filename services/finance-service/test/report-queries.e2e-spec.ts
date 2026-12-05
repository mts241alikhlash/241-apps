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
import { IIdentityPort } from '@mts241alikhlash/nest-core/identity'
import { seedFinance } from '../prisma/seeds/finance-seed-data.js'
import { AppModule } from '../src/app.module.js'
import { CreateCashTransactionUseCase } from '../src/cash-transaction/application/use-cases/create-cash-transaction/create-cash-transaction.use-case.js'
import { VoidCashTransactionUseCase } from '../src/cash-transaction/application/use-cases/void-cash-transaction/void-cash-transaction.use-case.js'
import { PrismaService } from '../src/core/database/prisma.service.js'
import { PostManualJournalUseCase } from '../src/journal/application/use-cases/post-manual-journal/post-manual-journal.use-case.js'
import { PostOpeningBalanceUseCase } from '../src/journal/application/use-cases/post-opening-balance/post-opening-balance.use-case.js'
import { ISchoolProfilePort } from '../src/platform/school-profile/school-profile.port.js'
import { ExportReportUseCase } from '../src/report/application/use-cases/export-report/export-report.use-case.js'
import { CreateFundTransferUseCase } from '../src/transfer/application/use-cases/create-fund-transfer/create-fund-transfer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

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

describe('Dashboard & ISAK 35 Financial Reports Postgres identities (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let grantedPermissions: string[] = []
  let bearer: string

  let postOpeningBalance: PostOpeningBalanceUseCase
  let createCashTx: CreateCashTransactionUseCase
  let voidCashTx: VoidCashTransactionUseCase
  let createFundTransfer: CreateFundTransferUseCase
  let postManualJournal: PostManualJournalUseCase
  let exportReport: ExportReportUseCase

  let cashAccountId: string
  let cashCoaId: string
  let sppFundId: string
  let ppdbFundId: string
  let ujianFundId: string
  let infaqFundId: string
  let sppInflowCatId: string
  let sppTransportCatId: string
  let infaqInflowCatId: string
  let receivableSppId: string
  let revenueSppId: string
  let contraRevenueId: string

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
    const sppFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'SPP' },
    })
    const ppdbFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'PPDB' },
    })
    const ujianFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'UJIAN' },
    })
    const infaqFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'INFAQ' },
    })
    const sppInflow = await prisma.transactionCategory.findUniqueOrThrow({
      where: { fundId_code: { fundId: sppFund.id, code: 'UANG_SPP' } },
    })
    const sppTransport = await prisma.transactionCategory.findUniqueOrThrow({
      where: {
        fundId_code: { fundId: sppFund.id, code: 'TRANSPORT_PERJALANAN' },
      },
    })
    const infaqInflow = await prisma.transactionCategory.findUniqueOrThrow({
      where: {
        fundId_code: { fundId: infaqFund.id, code: 'PENERIMAAN_INFAQ' },
      },
    })
    const receivableSpp = await prisma.account.findUniqueOrThrow({
      where: { code: '1201' },
    })
    const revenueSpp = await prisma.account.findUniqueOrThrow({
      where: { code: '4101' },
    })
    const contraRevenue = await prisma.account.findUniqueOrThrow({
      where: { code: '4901' },
    })

    cashAccountId = cashAccount.id
    cashCoaId = cashAccount.coaAccountId
    sppFundId = sppFund.id
    ppdbFundId = ppdbFund.id
    ujianFundId = ujianFund.id
    infaqFundId = infaqFund.id
    sppInflowCatId = sppInflow.id
    sppTransportCatId = sppTransport.id
    infaqInflowCatId = infaqInflow.id
    receivableSppId = receivableSpp.id
    revenueSppId = revenueSpp.id
    contraRevenueId = contraRevenue.id

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(IIdentityPort)
      .useValue({
        resolve: () =>
          Promise.resolve({
            userId: ACTOR_ID,
            identifier: 'bendahara',
            sessionId: '55555555-5555-4555-8555-555555555555',
            roles: ['TREASURER'],
            permissions: grantedPermissions,
          }),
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
      .compile()

    postOpeningBalance = moduleRef.get(PostOpeningBalanceUseCase)
    createCashTx = moduleRef.get(CreateCashTransactionUseCase)
    voidCashTx = moduleRef.get(VoidCashTransactionUseCase)
    createFundTransfer = moduleRef.get(CreateFundTransferUseCase)
    postManualJournal = moduleRef.get(PostManualJournalUseCase)
    exportReport = moduleRef.get(ExportReportUseCase)

    app = moduleRef.createNestApplication()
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
    bearer = `Bearer ${new JwtService({ secret: process.env.JWT_SECRET }).sign({
      sub: ACTOR_ID,
      type: 'access',
    })}`
  }, 60_000)

  beforeEach(async () => {
    grantedPermissions = []
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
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
    if (app) await app.close()
    if (prisma) await prisma.$disconnect()
  })

  async function seedSampleLedger(): Promise<void> {
    await postOpeningBalance.execute({
      entryDate: new Date('2026-12-01T00:00:00.000Z'),
      description: 'Saldo Awal Desember',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 2_000_000_00n,
          creditCents: 0n,
        },
        {
          accountId: cashCoaId,
          fundId: ppdbFundId,
          debitCents: 1_500_000_00n,
          creditCents: 0n,
        },
      ],
    })

    await createCashTx.execute({
      direction: 'INFLOW',
      transactionDate: new Date('2026-12-02T00:00:00.000Z'),
      cashAccountId,
      fundId: sppFundId,
      categoryId: sppInflowCatId,
      amountCents: 500_000_00n,
      description: 'Penerimaan SPP Desember',
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })

    await createCashTx.execute({
      direction: 'INFLOW',
      transactionDate: new Date('2026-12-03T00:00:00.000Z'),
      cashAccountId,
      fundId: infaqFundId,
      categoryId: infaqInflowCatId,
      amountCents: 300_000_00n,
      description: 'Penerimaan Infaq Jumat',
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })

    await createCashTx.execute({
      direction: 'OUTFLOW',
      transactionDate: new Date('2026-12-04T00:00:00.000Z'),
      cashAccountId,
      fundId: sppFundId,
      categoryId: sppTransportCatId,
      amountCents: 200_000_00n,
      description: 'Transport Rapat KKM',
      approveImmediately: true,
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })

    await createFundTransfer.execute({
      transferDate: new Date('2026-12-05T00:00:00.000Z'),
      cashAccountId,
      fromFundId: sppFundId,
      toFundId: ujianFundId,
      amountCents: 400_000_00n,
      description: 'Subsidi Pelaksanaan Ujian',
      actorId: ACTOR_ID,
    })

    const voidTarget = await createCashTx.execute({
      direction: 'INFLOW',
      transactionDate: new Date('2026-12-06T00:00:00.000Z'),
      cashAccountId,
      fundId: sppFundId,
      categoryId: sppInflowCatId,
      amountCents: 150_000_00n,
      description: 'Salah input SPP',
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })
    await voidCashTx.execute({
      id: voidTarget.id,
      voidReason: 'Batal karena dobel catat',
      reversalDate: new Date('2026-12-06T00:00:00.000Z'),
      actorId: ACTOR_ID,
    })

    await createCashTx.execute({
      direction: 'OUTFLOW',
      transactionDate: new Date('2026-12-07T00:00:00.000Z'),
      cashAccountId,
      fundId: sppFundId,
      categoryId: sppTransportCatId,
      amountCents: 100_000_00n,
      description: 'Pengajuan transport menunggu approval',
      submitImmediately: true,
      actorId: ACTOR_ID,
      canApprove: false,
      canSubmit: true,
    })

    await postManualJournal.execute({
      entryDate: new Date('2026-12-08T00:00:00.000Z'),
      description: 'Tagihan & keringanan SPP',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: receivableSppId,
          fundId: sppFundId,
          debitCents: 250_000_00n,
          creditCents: 0n,
        },
        {
          accountId: revenueSppId,
          fundId: sppFundId,
          debitCents: 0n,
          creditCents: 250_000_00n,
        },
      ],
    })
    await postManualJournal.execute({
      entryDate: new Date('2026-12-08T00:00:00.000Z'),
      description: 'Potongan anak guru',
      actorId: ACTOR_ID,
      lines: [
        {
          accountId: contraRevenueId,
          fundId: sppFundId,
          debitCents: 50_000_00n,
          creditCents: 0n,
        },
        {
          accountId: receivableSppId,
          fundId: sppFundId,
          debitCents: 0n,
          creditCents: 50_000_00n,
        },
      ],
    })
  }

  it('satisfies all ISAK 35 accounting identities and Excel export against Postgres', async () => {
    await seedSampleLedger()
    grantedPermissions = [
      'finance-dashboards.read',
      'finance-reports.read',
      'finance-reports.export',
    ]

    const dashRes = await request(server)
      .get('/finance-dashboard?year=2026')
      .set('Authorization', bearer)
      .expect(200)

    const dash = dashRes.body.data
    const sumCashAccounts = dash.cashAccounts.reduce(
      (sum: number, item: { balance: number }) => sum + item.balance,
      0,
    )
    const sumFunds = dash.funds.reduce(
      (sum: number, item: { cashBalance: number }) => sum + item.cashBalance,
      0,
    )
    expect(sumCashAccounts).toBe(4_100_000)
    expect(sumFunds).toBe(sumCashAccounts)
    expect(dash.totalCashBalance).toBe(sumCashAccounts)
    expect(dash.pendingApprovalCount).toBe(1)

    const decPoint = dash.monthlySeries.find(
      (m: { month: string }) => m.month === '2026-12',
    )
    expect(decPoint.inflow).toBe(800_000)
    expect(decPoint.outflow).toBe(200_000)

    const tbRes = await request(server)
      .get(
        '/finance-reports/trial-balance?fromDate=2026-12-01&toDate=2026-12-31',
      )
      .set('Authorization', bearer)
      .expect(200)
    const tb = tbRes.body.data
    expect(tb.totalDebit).toBe(tb.totalCredit)
    expect(tb.totalPeriodDebit).toBe(tb.totalPeriodCredit)
    expect(tb.isBalanced).toBe(true)

    const bsRes = await request(server)
      .get('/finance-reports/balance-sheet?asOfDate=2026-12-31')
      .set('Authorization', bearer)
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
    expect(bs.totals.assets.unrestricted).toBe(2_100_000)
    expect(bs.totals.assets.restricted).toBe(2_200_000)

    const actRes = await request(server)
      .get('/finance-reports/activity?fromDate=2026-12-01&toDate=2026-12-31')
      .set('Authorization', bearer)
      .expect(200)
    const act = actRes.body.data
    expect(act.surplusDeficit.unrestricted).toBe(500_000)
    expect(act.surplusDeficit.restricted).toBe(300_000)
    expect(act.netAssetReclassification.unrestricted).toBe(-400_000)
    expect(act.netAssetReclassification.restricted).toBe(400_000)
    expect(act.netAssetReclassification.total).toBe(0)
    expect(act.endingNetAssets.unrestricted).toBe(
      bs.totals.netAssets.unrestricted,
    )
    expect(act.endingNetAssets.restricted).toBe(bs.totals.netAssets.restricted)
    expect(act.endingNetAssets.total).toBe(bs.totals.netAssets.total)

    const fundCbRes = await request(server)
      .get(
        `/finance-reports/fund-cashbook?fundId=${sppFundId}&fromDate=2026-12-01&toDate=2026-12-31`,
      )
      .set('Authorization', bearer)
      .expect(200)
    const fundCb = fundCbRes.body.data
    expect(fundCb.endingBalance).toBe(1_900_000)
    const categoryNet = fundCb.categoryBreakdown.reduce(
      (sum: number, c: { net: number }) => sum + c.net,
      0,
    )
    expect(fundCb.openingBalance + categoryNet).toBe(fundCb.endingBalance)

    const bkuRes = await request(server)
      .get('/finance-reports/cashbook?fromDate=2026-12-01&toDate=2026-12-31')
      .set('Authorization', bearer)
      .expect(200)
    expect(bkuRes.body.data.endingBalance).toBe(4_100_000)

    const glRes = await request(server)
      .get(
        `/finance-reports/general-ledger?accountId=${contraRevenueId}&fromDate=2026-12-01&toDate=2026-12-31`,
      )
      .set('Authorization', bearer)
      .expect(200)
    expect(glRes.body.data.accounts[0].endingBalance).toBe(50_000)

    const cfRes = await request(server)
      .get('/finance-reports/cash-flow?fromDate=2026-12-01&toDate=2026-12-31')
      .set('Authorization', bearer)
      .expect(200)
    const cf = cfRes.body.data
    expect(cf.isReconciled).toBe(true)
    expect(cf.openingCash + cf.netCashChange).toBe(cf.endingCash)
    expect(cf.endingCash).toBe(4_100_000)

    const exported = await exportReport.execute({
      reportType: 'balance-sheet',
      format: 'xlsx',
      asOfDate: new Date('2026-12-31T00:00:00.000Z'),
    })
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(exported.buffer as unknown as ExcelJS.Buffer)
    expect(wb.worksheets[0].getCell(1, 1).text).toContain(
      'MTs Persis 241 Al-Ikhlash',
    )

    grantedPermissions = ['finance-reports.read']
    await request(server)
      .get(
        '/finance-reports/balance-sheet/export?format=xlsx&asOfDate=2026-12-31',
      )
      .set('Authorization', bearer)
      .expect(403)

    grantedPermissions = ['finance-reports.export']
    const exportHttp = await request(server)
      .get(
        '/finance-reports/balance-sheet/export?format=xlsx&asOfDate=2026-12-31',
      )
      .set('Authorization', bearer)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => callback(null, Buffer.concat(chunks)))
      })
      .expect(200)
    expect(exportHttp.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    expect((exportHttp.body as Buffer).subarray(0, 2).toString('utf8')).toBe(
      'PK',
    )
  })

  it('tracks cross-period reversals accurately across asOfDate cutoffs', async () => {
    grantedPermissions = ['finance-reports.read']
    const novTx = await createCashTx.execute({
      direction: 'INFLOW',
      transactionDate: new Date('2026-11-20T00:00:00.000Z'),
      cashAccountId,
      fundId: sppFundId,
      categoryId: sppInflowCatId,
      amountCents: 600_000_00n,
      description: 'Penerimaan November sebelum void',
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })
    await voidCashTx.execute({
      id: novTx.id,
      voidReason: 'Void lintas bulan di Desember',
      reversalDate: new Date('2026-12-05T00:00:00.000Z'),
      actorId: ACTOR_ID,
    })

    const novBs = await request(server)
      .get('/finance-reports/balance-sheet?asOfDate=2026-11-30')
      .set('Authorization', bearer)
      .expect(200)
    expect(novBs.body.data.totals.assets.unrestricted).toBe(600_000)
    expect(novBs.body.data.isBalanced).toBe(true)

    const decBs = await request(server)
      .get('/finance-reports/balance-sheet?asOfDate=2026-12-31')
      .set('Authorization', bearer)
      .expect(200)
    expect(decBs.body.data.totals.assets.unrestricted).toBe(0)
    expect(decBs.body.data.totals.netAssets.unrestricted).toBe(0)
    expect(decBs.body.data.isBalanced).toBe(true)

    const decCashbook = await request(server)
      .get('/finance-reports/cashbook?fromDate=2026-12-01&toDate=2026-12-31')
      .set('Authorization', bearer)
      .expect(200)
    expect(decCashbook.body.data.openingBalance).toBe(600_000)
    expect(decCashbook.body.data.totalCredit).toBe(600_000)
    expect(decCashbook.body.data.endingBalance).toBe(0)
  })
})
