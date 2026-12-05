import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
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
import { IIdentityPort } from '@mts241alikhlash/nest-core/identity'
import { seedFinance } from '../prisma/seeds/finance-seed-data.js'
import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/core/database/prisma.service.js'
import { ApiConflictException } from '../src/core/filters/api-exception.js'
import { PrismaFiscalPeriodRepository } from '../src/fiscal-period/infrastructure/persistence/prisma/prisma-fiscal-period.repository.js'
import { PrismaLedgerAdapter } from '../src/ledger/infrastructure/prisma-ledger.adapter.js'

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

describe('PrismaLedgerAdapter & FiscalPeriod Postgres concurrency (e2e)', () => {
  let prisma: PrismaService
  let app: INestApplication
  let server: Server
  let adapter: PrismaLedgerAdapter
  let fiscalPeriods: PrismaFiscalPeriodRepository
  let grantedPermissions: string[] = []
  const auditCreate = vi.fn().mockResolvedValue(undefined)
  let bearer: string

  let cashAccountId: string
  let cashCoaId: string
  let netAssetUnrestrictedId: string
  let revenueSppId: string
  let expenseOpsId: string
  let sppFundId: string
  let categoryInflowId: string
  let categoryOutflowId: string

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
    const netAsset = await prisma.account.findUniqueOrThrow({
      where: { code: '3101' },
    })
    const revSpp = await prisma.account.findUniqueOrThrow({
      where: { code: '4101' },
    })
    const expOps = await prisma.account.findUniqueOrThrow({
      where: { code: '5106' },
    })
    const sppFund = await prisma.fund.findUniqueOrThrow({
      where: { code: 'SPP' },
    })
    const inflowCat = await prisma.transactionCategory.findFirstOrThrow({
      where: { fundId: sppFund.id, direction: 'INFLOW' },
    })
    const outflowCat = await prisma.transactionCategory.findFirstOrThrow({
      where: { fundId: sppFund.id, direction: 'OUTFLOW' },
    })

    cashAccountId = cashAccount.id
    cashCoaId = cashAccount.coaAccountId
    netAssetUnrestrictedId = netAsset.id
    revenueSppId = revSpp.id
    expenseOpsId = expOps.id
    sppFundId = sppFund.id
    categoryInflowId = inflowCat.id
    categoryOutflowId = outflowCat.id

    adapter = new PrismaLedgerAdapter(prisma)
    fiscalPeriods = new PrismaFiscalPeriodRepository(prisma)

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
      .useValue({ create: auditCreate })
      .compile()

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
    auditCreate.mockClear()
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
    if (app) {
      await app.close()
    }
    if (prisma) {
      await prisma.$disconnect()
    }
  })

  it('prevents double-spend under parallel outflows with advisory locks (409 INSUFFICIENT_BALANCE)', async () => {
    const entryDate = new Date('2026-12-04T00:00:00.000Z')
    await adapter.postJournal({
      entryDate,
      description: 'Opening Rp 1.000.000',
      sourceType: 'OPENING_BALANCE',
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 1_000_000_00n,
          creditCents: 0n,
        },
        {
          accountId: netAssetUnrestrictedId,
          fundId: sppFundId,
          debitCents: 0n,
          creditCents: 1_000_000_00n,
        },
      ],
    })

    const results = await Promise.allSettled([
      adapter.postJournal({
        entryDate,
        description: 'Concurrent outflow 1',
        sourceType: 'CASH_OUTFLOW',
        createdBy: ACTOR_ID,
        checkBalances: true,
        lines: [
          {
            accountId: expenseOpsId,
            fundId: sppFundId,
            categoryId: categoryOutflowId,
            debitCents: 700_000_00n,
            creditCents: 0n,
          },
          {
            accountId: cashCoaId,
            fundId: sppFundId,
            debitCents: 0n,
            creditCents: 700_000_00n,
          },
        ],
      }),
      adapter.postJournal({
        entryDate,
        description: 'Concurrent outflow 2',
        sourceType: 'CASH_OUTFLOW',
        createdBy: ACTOR_ID,
        checkBalances: true,
        lines: [
          {
            accountId: expenseOpsId,
            fundId: sppFundId,
            categoryId: categoryOutflowId,
            debitCents: 700_000_00n,
            creditCents: 0n,
          },
          {
            accountId: cashCoaId,
            fundId: sppFundId,
            debitCents: 0n,
            creditCents: 700_000_00n,
          },
        ],
      }),
    ])

    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')

    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toBeInstanceOf(ApiConflictException)
    expect((rejected[0].reason as ApiConflictException).code).toBe(
      'INSUFFICIENT_BALANCE',
    )

    const snapshot = await adapter.getBalancesSnapshot(
      [cashAccountId],
      [sppFundId],
    )
    expect(snapshot.cashAccountBalances.get(cashAccountId)).toBe(300_000_00n)
    expect(snapshot.fundCashBalances.get(sppFundId)).toBe(300_000_00n)
  })

  it('enforces PERIOD_CLOSED and INSUFFICIENT_BALANCE guards on reverseJournal', async () => {
    const octDate = new Date('2026-10-15T00:00:00.000Z')
    const novDate = new Date('2026-11-15T00:00:00.000Z')

    const octEntry = await adapter.postJournal({
      entryDate: octDate,
      description: 'October inflow',
      sourceType: 'CASH_INFLOW',
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 500_000_00n,
          creditCents: 0n,
        },
        {
          accountId: revenueSppId,
          fundId: sppFundId,
          categoryId: categoryInflowId,
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
      ],
    })

    await fiscalPeriods.close({ year: 2026, month: 10, actorId: ACTOR_ID })

    await expect(
      adapter.reverseJournal({
        journalEntryId: octEntry.id,
        reversedBy: ACTOR_ID,
        reversalDate: octDate,
      }),
    ).rejects.toMatchObject({ code: 'PERIOD_CLOSED' })

    const novInflow = await adapter.postJournal({
      entryDate: novDate,
      description: 'November inflow',
      sourceType: 'CASH_INFLOW',
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 500_000_00n,
          creditCents: 0n,
        },
        {
          accountId: revenueSppId,
          fundId: sppFundId,
          categoryId: categoryInflowId,
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
      ],
    })

    const novOutflow = await adapter.postJournal({
      entryDate: novDate,
      description: 'Spend 800k',
      sourceType: 'CASH_OUTFLOW',
      createdBy: ACTOR_ID,
      checkBalances: true,
      lines: [
        {
          accountId: expenseOpsId,
          fundId: sppFundId,
          categoryId: categoryOutflowId,
          debitCents: 800_000_00n,
          creditCents: 0n,
        },
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 0n,
          creditCents: 800_000_00n,
        },
      ],
    })

    await expect(
      adapter.reverseJournal({
        journalEntryId: novInflow.id,
        reversedBy: ACTOR_ID,
        reversalDate: novDate,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    const reversedOutflow = await adapter.reverseJournal({
      journalEntryId: novOutflow.id,
      reversedBy: ACTOR_ID,
      reversalDate: novDate,
    })

    expect(reversedOutflow.sourceType).toBe('REVERSAL')
    const afterOutflowReversal = await adapter.getBalancesSnapshot(
      [cashAccountId],
      [sppFundId],
    )
    expect(afterOutflowReversal.cashAccountBalances.get(cashAccountId)).toBe(
      1_000_000_00n,
    )

    await adapter.reverseJournal({
      journalEntryId: novInflow.id,
      reversedBy: ACTOR_ID,
      reversalDate: novDate,
    })
    const afterInflowReversal = await adapter.getBalancesSnapshot(
      [cashAccountId],
      [sppFundId],
    )
    expect(afterInflowReversal.cashAccountBalances.get(cashAccountId)).toBe(
      500_000_00n,
    )
  })

  it('generates strictly monotonic document numbers under parallel writes', async () => {
    const date = new Date('2026-12-10T00:00:00.000Z')
    const numbers = await Promise.all(
      Array.from({ length: 10 }, () =>
        adapter.withTransaction((tx) =>
          adapter.nextDocumentNumber(tx, 'KM', date),
        ),
      ),
    )

    const sorted = [...numbers].sort()
    expect(sorted).toEqual([
      'KM-202612-0001',
      'KM-202612-0002',
      'KM-202612-0003',
      'KM-202612-0004',
      'KM-202612-0005',
      'KM-202612-0006',
      'KM-202612-0007',
      'KM-202612-0008',
      'KM-202612-0009',
      'KM-202612-0010',
    ])
  })

  it('allows re-posting sourceRef only after the original entry is reversed', async () => {
    const date = new Date('2026-12-11T00:00:00.000Z')
    const sourceRef = `ADMISSION_PAYMENT:${randomUUID()}`

    const posted = await adapter.postJournal({
      entryDate: date,
      description: 'Admission import',
      sourceType: 'ADMISSION_IMPORT',
      sourceRef,
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: revenueSppId,
          fundId: sppFundId,
          categoryId: categoryInflowId,
          debitCents: 0n,
          creditCents: 200_000_00n,
        },
      ],
    })

    await expect(
      adapter.postJournal({
        entryDate: date,
        description: 'Duplicate import',
        sourceType: 'ADMISSION_IMPORT',
        sourceRef,
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: cashCoaId,
            fundId: sppFundId,
            debitCents: 200_000_00n,
            creditCents: 0n,
          },
          {
            accountId: revenueSppId,
            fundId: sppFundId,
            categoryId: categoryInflowId,
            debitCents: 0n,
            creditCents: 200_000_00n,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_SOURCE_REF' })

    await adapter.reverseJournal({
      journalEntryId: posted.id,
      reversedBy: ACTOR_ID,
      reversalDate: date,
    })

    const reposted = await adapter.postJournal({
      entryDate: date,
      description: 'Re-imported after reversal',
      sourceType: 'ADMISSION_IMPORT',
      sourceRef,
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: cashCoaId,
          fundId: sppFundId,
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: revenueSppId,
          fundId: sppFundId,
          categoryId: categoryInflowId,
          debitCents: 0n,
          creditCents: 200_000_00n,
        },
      ],
    })

    expect(reposted.status).toBe('POSTED')
  })

  it('blocks closing a period when a PENDING_APPROVAL CashTransaction exists in that month', async () => {
    await prisma.cashTransaction.create({
      data: {
        id: randomUUID(),
        documentNumber: 'KK-202612-0001',
        direction: 'OUTFLOW',
        transactionDate: new Date('2026-12-15T00:00:00.000Z'),
        cashAccountId,
        fundId: sppFundId,
        categoryId: categoryOutflowId,
        amount: '150000.00',
        description: 'Pending expense',
        status: 'PENDING_APPROVAL',
        createdBy: ACTOR_ID,
      },
    })

    await expect(
      fiscalPeriods.close({ year: 2026, month: 12, actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'PENDING_APPROVAL_EXISTS' })
  })

  it('enforces permissions, close/reopen lifecycle, and audit logging over HTTP', async () => {
    await request(server)
      .get('/finance-periods')
      .set('Authorization', bearer)
      .expect(403)

    grantedPermissions = [
      'finance-periods.read',
      'finance-periods.close',
      'finance-periods.reopen',
    ]

    const closedRes = await request(server)
      .post('/finance-periods/2026/12/close')
      .set('Authorization', bearer)
      .expect(200)
    expect((closedRes.body as { data: { status: string } }).data.status).toBe(
      'CLOSED',
    )

    await request(server)
      .post('/finance-periods/2026/12/reopen')
      .set('Authorization', bearer)
      .send({ reopenReason: '' })
      .expect(400)

    const reopenedRes = await request(server)
      .post('/finance-periods/2026/12/reopen')
      .set('Authorization', bearer)
      .send({ reopenReason: 'Rekonsiliasi akhir bulan' })
      .expect(200)
    expect(
      (reopenedRes.body as { data: { status: string; reopenReason: string } })
        .data,
    ).toMatchObject({
      status: 'OPEN',
      reopenReason: 'Rekonsiliasi akhir bulan',
    })
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'finance-periods.reopen',
        resource: 'finance-periods',
      }),
    )

    const listRes = await request(server)
      .get('/finance-periods?year=2026')
      .set('Authorization', bearer)
      .expect(200)
    expect(
      (listRes.body as { data: { year: number; month: number }[] }).data,
    ).toHaveLength(1)
  })

  it('reverses entries with deactivated/soft-deleted COA and enforces soft-deleted CashAccount balance checks', async () => {
    const customRevCoa = await prisma.account.create({
      data: {
        id: randomUUID(),
        code: '4999',
        name: 'Custom Revenue Temp',
        type: 'REVENUE',
        normalBalance: 'CREDIT',
        isPosting: true,
        isSystem: false,
        isActive: true,
      },
    })
    const customCashCoa = await prisma.account.create({
      data: {
        id: randomUUID(),
        code: '1199',
        name: 'Bank Temp',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        isPosting: true,
        isSystem: false,
        isActive: true,
      },
    })
    const customCashAccount = await prisma.cashAccount.create({
      data: {
        id: randomUUID(),
        code: 'BANK_TEMP',
        name: 'Bank Temp',
        type: 'BANK',
        coaAccountId: customCashCoa.id,
        isDefault: false,
        isActive: true,
      },
    })
    const entryDate = new Date('2026-12-12T00:00:00.000Z')

    try {
      const inflow1 = await adapter.postJournal({
        entryDate,
        description: 'Temp inflow 1',
        sourceType: 'CASH_INFLOW',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: customCashCoa.id,
            fundId: sppFundId,
            debitCents: 300_000_00n,
            creditCents: 0n,
          },
          {
            accountId: customRevCoa.id,
            fundId: sppFundId,
            debitCents: 0n,
            creditCents: 300_000_00n,
          },
        ],
      })

      const inflow2 = await adapter.postJournal({
        entryDate,
        description: 'Temp inflow 2',
        sourceType: 'CASH_INFLOW',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: customCashCoa.id,
            fundId: sppFundId,
            debitCents: 200_000_00n,
            creditCents: 0n,
          },
          {
            accountId: revenueSppId,
            fundId: sppFundId,
            categoryId: categoryInflowId,
            debitCents: 0n,
            creditCents: 200_000_00n,
          },
        ],
      })

      const outflow1 = await adapter.postJournal({
        entryDate,
        description: 'Spend from custom cash account',
        sourceType: 'CASH_OUTFLOW',
        createdBy: ACTOR_ID,
        checkBalances: true,
        lines: [
          {
            accountId: expenseOpsId,
            fundId: sppFundId,
            categoryId: categoryOutflowId,
            debitCents: 350_000_00n,
            creditCents: 0n,
          },
          {
            accountId: customCashCoa.id,
            fundId: sppFundId,
            debitCents: 0n,
            creditCents: 350_000_00n,
          },
        ],
      })

      const deletedAt = new Date()
      await prisma.account.update({
        where: { id: customRevCoa.id },
        data: { isActive: false, deletedAt },
      })
      await prisma.cashAccount.update({
        where: { id: customCashAccount.id },
        data: { isActive: false, deletedAt },
      })

      await expect(
        adapter.reverseJournal({
          journalEntryId: inflow2.id,
          reversedBy: ACTOR_ID,
          reversalDate: entryDate,
        }),
      ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

      await adapter.reverseJournal({
        journalEntryId: outflow1.id,
        reversedBy: ACTOR_ID,
        reversalDate: entryDate,
      })

      const reversed = await adapter.reverseJournal({
        journalEntryId: inflow1.id,
        reversedBy: ACTOR_ID,
        reversalDate: entryDate,
      })
      expect(reversed.status).toBe('POSTED')
      expect(reversed.reversesEntryId).toBe(inflow1.id)
    } finally {
      await prisma.$executeRawUnsafe(
        `TRUNCATE TABLE "journal_lines", "journal_entries" RESTART IDENTITY CASCADE`,
      )
      await prisma.cashAccount.deleteMany({
        where: { id: customCashAccount.id },
      })
      await prisma.account.deleteMany({
        where: { id: { in: [customCashCoa.id, customRevCoa.id] } },
      })
    }
  })
})
