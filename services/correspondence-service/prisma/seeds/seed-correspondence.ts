import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { pgSslOptions } from '@mts241alikhlash/nest-core/database'
import { Prisma, PrismaClient } from '../../src/generated/prisma/client.js'
import {
  type CorrespondenceSeedStore,
  seedCorrespondence,
} from './correspondence-seed-data.js'

const connectionString =
  process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ''

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
    ...pgSslOptions(connectionString),
  }),
})

const store: CorrespondenceSeedStore = {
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

seedCorrespondence(store)
  .then(() => {
    console.log('Correspondence seed completed')
  })
  .catch((error: unknown) => {
    console.error('Correspondence seed failed:', error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
