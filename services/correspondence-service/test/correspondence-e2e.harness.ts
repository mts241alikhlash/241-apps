import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { Server } from 'node:http'
import {
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import type { Response as SupertestResponse } from 'supertest'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ROUTE_OPTIONS } from '@mts241alikhlash/nest-core/config'
import {
  IIdentityPort,
  type Identity,
} from '@mts241alikhlash/nest-core/identity'
import {
  type CorrespondenceSeedStore,
  seedCorrespondence,
} from '../prisma/seeds/correspondence-seed-data.js'
import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/core/database/prisma.service.js'
import { StorageService } from '../src/core/storage/storage.service.js'
import { Prisma } from '../src/generated/prisma/client.js'
import { IAcademicLookupPort } from '../src/platform/academic-lookup/academic-lookup.port.js'
import { IHrDirectoryPort } from '../src/platform/hr-directory/hr-directory.port.js'
import { IProfileBatchPort } from '../src/platform/profile-batch/profile-batch.port.js'
import { ISchoolProfileLookupPort } from '../src/platform/school-profile/school-profile.port.js'
import { IStudentDirectoryPort } from '../src/platform/student-directory/student-directory.port.js'

const VITEST_DEFAULT_DB_URL = 'postgresql://test:test@localhost:5432/test'

function resolveE2eDatabaseUrl(): string {
  if (process.env.CORRESPONDENCE_E2E_DATABASE_URL) {
    return process.env.CORRESPONDENCE_E2E_DATABASE_URL
  }
  if (
    process.env.DATABASE_URL &&
    process.env.DATABASE_URL !== VITEST_DEFAULT_DB_URL
  ) {
    const url = new URL(process.env.DATABASE_URL)
    url.pathname = '/correspondence_e2e'
    return url.toString()
  }
  return 'postgresql://mts241:mts241@localhost:5433/correspondence_e2e?sslmode=disable'
}

export const E2E_DATABASE_URL = resolveE2eDatabaseUrl()
const targetDbName = new URL(E2E_DATABASE_URL).pathname.slice(1)
if (!targetDbName.endsWith('_e2e')) {
  throw new Error(
    `Refusing to run E2E against non-e2e database: ${targetDbName}`,
  )
}

process.env.DATABASE_URL = E2E_DATABASE_URL
process.env.DIRECT_URL = E2E_DATABASE_URL
process.env.SCHOOL_TIME_ZONE ??= 'Asia/Jakarta'
process.env.JWT_SECRET ??= 'e2e-test-jwt-secret-minimum-32-chars'
process.env.IDENTITY_SERVICE_URL ??= 'http://localhost:3000'
process.env.ACADEMIC_SERVICE_URL ??= 'http://localhost:3200'
process.env.STUDENT_SERVICE_URL ??= 'http://localhost:3900'
process.env.HR_SERVICE_URL ??= 'http://localhost:3800'
process.env.PROVISIONING_SERVICE_TOKEN ??= 'e2e-test-provisioning-token'
process.env.S3_ENDPOINT ??= 'http://localhost:9000'
process.env.S3_BUCKET ??= 'e2e'
process.env.S3_ACCESS_KEY_ID ??= 'e2e'
process.env.S3_SECRET_ACCESS_KEY ??= 'e2e-secret'

export const ACTOR_IDS = {
  TU_USER: '11111111-1111-4111-8111-111111111101',
  DIGITAL_SIGNER: '11111111-1111-4111-8111-111111111102',
  STAFF_A: '11111111-1111-4111-8111-111111111103',
  STAFF_B: '11111111-1111-4111-8111-111111111104',
  OUTSIDER: '11111111-1111-4111-8111-111111111105',
} as const

export type ActorRole = keyof typeof ACTOR_IDS

const TU_PERMISSIONS = [
  'correspondence-settings.read',
  'correspondence-settings.manage',
  'correspondence-categories.read',
  'correspondence-categories.manage',
  'correspondence-letters.read',
  'correspondence-letters.create',
  'correspondence-letters.update',
  'correspondence-letters.void',
  'correspondence-letters.delete',
  'correspondence-incoming.read',
  'correspondence-incoming.create',
  'correspondence-incoming.update',
  'correspondence-incoming.delete',
  'correspondence-dispositions.read',
  'correspondence-dispositions.manage',
]

const DIGITAL_SIGNER_PERMISSIONS = [
  'correspondence-letters.read',
  'correspondence-letters.create',
  'correspondence-letters.update',
  'correspondence-letters.sign-digital',
]

const OWN_DISPOSITION_PERMISSIONS = [
  'correspondence-dispositions.read-own',
  'correspondence-dispositions.update-own',
]

const ROLE_IDENTITIES: Record<ActorRole, Identity> = {
  TU_USER: {
    userId: ACTOR_IDS.TU_USER,
    identifier: 'tu-persuratan',
    sessionId: '55555555-5555-4555-8555-555555555501',
    roles: ['STAFF'],
    permissions: TU_PERMISSIONS,
  },
  DIGITAL_SIGNER: {
    userId: ACTOR_IDS.DIGITAL_SIGNER,
    identifier: 'kepala-madrasah',
    sessionId: '55555555-5555-4555-8555-555555555502',
    roles: ['PRINCIPAL'],
    permissions: DIGITAL_SIGNER_PERMISSIONS,
  },
  STAFF_A: {
    userId: ACTOR_IDS.STAFF_A,
    identifier: 'staff-a',
    sessionId: '55555555-5555-4555-8555-555555555503',
    roles: ['TEACHER'],
    permissions: OWN_DISPOSITION_PERMISSIONS,
  },
  STAFF_B: {
    userId: ACTOR_IDS.STAFF_B,
    identifier: 'staff-b',
    sessionId: '55555555-5555-4555-8555-555555555504',
    roles: ['STAFF'],
    permissions: OWN_DISPOSITION_PERMISSIONS,
  },
  OUTSIDER: {
    userId: ACTOR_IDS.OUTSIDER,
    identifier: 'outsider',
    sessionId: '55555555-5555-4555-8555-555555555505',
    roles: ['OPERATOR'],
    permissions: ['users.read'],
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

function buildSeedStore(prisma: PrismaService): CorrespondenceSeedStore {
  return {
    async upsertSetting(item) {
      await prisma.correspondenceSetting.upsert({
        where: { key: item.key },
        create: item,
        update: {},
      })
    },
    findActiveCategoryByCode(code) {
      return prisma.letterCategory.findFirst({
        where: { code, deletedAt: null },
        select: { id: true },
      })
    },
    createCategory(item) {
      return prisma.letterCategory.create({
        data: item,
        select: { id: true },
      })
    },
    findActiveTemplateByCategoryAndName(categoryId, name) {
      return prisma.letterTemplate.findFirst({
        where: { categoryId, name, deletedAt: null },
        select: { id: true },
      })
    },
    createTemplate(item) {
      const { decreeSections, ...rest } = item
      return prisma.letterTemplate.create({
        data: {
          ...rest,
          decreeSections:
            decreeSections === null
              ? Prisma.JsonNull
              : (decreeSections as unknown as Prisma.InputJsonValue),
        },
        select: { id: true },
      })
    },
  }
}

export function makePngBuffer(tag: string): Buffer {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from(`PNG-${tag}`, 'utf8'),
  ])
}

export function makePdfBuffer(tag: string): Buffer {
  return Buffer.from(
    `%PDF-1.4\n% ${tag}\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n`,
    'utf8',
  )
}

export function parseBinaryBody(
  res: SupertestResponse,
  callback: (err: Error | null, body: Buffer) => void,
): void {
  const chunks: Buffer[] = []
  res.on('data', (chunk: Buffer) => chunks.push(chunk))
  res.on('end', () => callback(null, Buffer.concat(chunks)))
}

export interface StoredObject {
  buffer: Buffer
  mimeType: string
}

export interface CorrespondenceE2eContext {
  prisma: PrismaService
  app: INestApplication
  server: Server
  tokens: Record<ActorRole, string>
  storedObjects: Map<string, StoredObject>
  auditCreate: ReturnType<typeof vi.fn>
  reset: () => Promise<void>
  close: () => Promise<void>
}

export async function createCorrespondenceE2eContext(): Promise<CorrespondenceE2eContext> {
  await ensureE2eDatabaseExists()
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    stdio: 'pipe',
    env: {
      ...process.env,
      DATABASE_URL: E2E_DATABASE_URL,
      DIRECT_URL: E2E_DATABASE_URL,
    },
  })

  const prisma = new PrismaService(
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

  const storedObjects = new Map<string, StoredObject>()
  const auditCreate = vi.fn().mockResolvedValue(undefined)
  const jwt = new JwtService({ secret: process.env.JWT_SECRET })

  const tokens: Record<ActorRole, string> = {
    TU_USER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.TU_USER, type: 'access' })}`,
    DIGITAL_SIGNER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.DIGITAL_SIGNER, type: 'access' })}`,
    STAFF_A: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STAFF_A, type: 'access' })}`,
    STAFF_B: `Bearer ${jwt.sign({ sub: ACTOR_IDS.STAFF_B, type: 'access' })}`,
    OUTSIDER: `Bearer ${jwt.sign({ sub: ACTOR_IDS.OUTSIDER, type: 'access' })}`,
  }

  const identityBySub = new Map<string, Identity>(
    Object.values(ROLE_IDENTITIES).map((item) => [item.userId, item]),
  )

  const profilesByUserId = new Map<
    string,
    {
      userId: string
      name: string
      gender: string | null
      birthPlace: string | null
      birthDate: string | null
    }
  >([
    [
      ACTOR_IDS.STAFF_A,
      {
        userId: ACTOR_IDS.STAFF_A,
        name: 'Ahmad Staff',
        gender: 'L',
        birthPlace: 'Garut',
        birthDate: '1990-01-01',
      },
    ],
    [
      ACTOR_IDS.STAFF_B,
      {
        userId: ACTOR_IDS.STAFF_B,
        name: 'Budi Staff',
        gender: 'L',
        birthPlace: 'Garut',
        birthDate: '1992-05-05',
      },
    ],
  ])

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
    .overrideProvider(ISchoolProfileLookupPort)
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
    .overrideProvider(IProfileBatchPort)
    .useValue({
      findByUserIds: (userIds: string[]) =>
        Promise.resolve(
          userIds
            .map((id) => profilesByUserId.get(id))
            .filter((item) => item !== undefined),
        ),
    })
    .overrideProvider(IHrDirectoryPort)
    .useValue({
      listDirectory: () =>
        Promise.resolve([
          {
            id: '22222222-2222-4222-8222-222222222201',
            userId: ACTOR_IDS.STAFF_A,
            nip: '199001012015011001',
            positions: ['Guru Bahasa Arab'],
          },
          {
            id: '22222222-2222-4222-8222-222222222202',
            userId: ACTOR_IDS.STAFF_B,
            nip: '199205052018011002',
            positions: ['Staf Perpustakaan'],
          },
        ]),
    })
    .overrideProvider(IStudentDirectoryPort)
    .useValue({
      listActiveStudents: () => Promise.resolve([]),
    })
    .overrideProvider(IAcademicLookupPort)
    .useValue({
      getActiveAcademicYear: () =>
        Promise.resolve({
          id: '33333333-3333-4333-8333-333333333301',
          name: '2026/2027',
        }),
      listClassroomsByAcademicYear: () => Promise.resolve([]),
    })
    .overrideProvider(StorageService)
    .useValue({
      uploadFile: (buffer: Buffer, key: string, mimeType: string) => {
        storedObjects.set(key, { buffer, mimeType })
        return Promise.resolve(key)
      },
      deleteFile: (key: string) => {
        storedObjects.delete(key)
        return Promise.resolve()
      },
      getObjectStream: (key: string) => {
        const item = storedObjects.get(key)
        if (!item) {
          return Promise.reject(new NotFoundException('Berkas tidak ditemukan'))
        }
        return Promise.resolve({
          stream: Readable.from(item.buffer),
          contentType: item.mimeType,
          contentLength: item.buffer.length,
        })
      },
    })
    .compile()

  const app = moduleRef.createNestApplication({ ...ROUTE_OPTIONS })
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  )
  await app.init()
  const server = app.getHttpServer() as Server

  const reset = async (): Promise<void> => {
    storedObjects.clear()
    auditCreate.mockClear()
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "letter_dispositions",
        "incoming_letters",
        "incoming_agenda_counters",
        "outgoing_letters",
        "letter_templates",
        "letter_sequence_counters",
        "letter_categories",
        "correspondence_signers",
        "correspondence_settings"
      RESTART IDENTITY CASCADE
    `)
    await seedCorrespondence(buildSeedStore(prisma))
  }

  const close = async (): Promise<void> => {
    await app.close()
    await prisma.$disconnect()
  }

  return {
    prisma,
    app,
    server,
    tokens,
    storedObjects,
    auditCreate,
    reset,
    close,
  }
}
