import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { pgSslOptions } from '@mts241alikhlash/nest-core/database'
import { PrismaClient } from '../../src/generated/prisma/client.js'
import { seedFinance } from './finance-seed-data.js'

const connectionString =
  process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ''

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
    ...pgSslOptions(connectionString),
  }),
})

seedFinance(prisma)
  .then(() => {
    console.log('Finance reference seed completed')
  })
  .catch((error: unknown) => {
    console.error('Finance seed failed:', error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
