import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { PortalSchoolProfile } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { SchoolProfileEntity } from '../../domain/entities/school-profile.entity.js'
import {
  extractEditorialFileIds,
  mergeEditorialWithDefaults,
  type SchoolProfileEditorial,
} from '../../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../../domain/repositories/school-profile-repository.interface.js'

const DEFAULT_SCHOOL_PROFILE_KEY = 'default'

function toEntity(row: PortalSchoolProfile): SchoolProfileEntity {
  return {
    id: row.id,
    key: row.key,
    published:
      row.published !== null ? mergeEditorialWithDefaults(row.published) : null,
    draft: row.draft !== null ? mergeEditorialWithDefaults(row.draft) : null,
    publishedAt: row.publishedAt,
    publishedById: row.publishedById,
    draftUpdatedAt: row.draftUpdatedAt,
    draftUpdatedById: row.draftUpdatedById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

@Injectable()
export class PrismaSchoolProfileRepository extends ISchoolProfileRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findDefault(): Promise<SchoolProfileEntity | null> {
    const row = await this.prisma.portalSchoolProfile.findUnique({
      where: { key: DEFAULT_SCHOOL_PROFILE_KEY },
    })
    return row ? toEntity(row) : null
  }

  async saveDraft(
    draft: SchoolProfileEditorial,
    userId: string,
  ): Promise<SchoolProfileEntity> {
    const draftJson = draft as unknown as Prisma.InputJsonValue
    const now = new Date()
    const row = await this.prisma.portalSchoolProfile.upsert({
      where: { key: DEFAULT_SCHOOL_PROFILE_KEY },
      create: {
        key: DEFAULT_SCHOOL_PROFILE_KEY,
        draft: draftJson,
        draftUpdatedAt: now,
        draftUpdatedById: userId,
      },
      update: {
        draft: draftJson,
        draftUpdatedAt: now,
        draftUpdatedById: userId,
      },
    })
    return toEntity(row)
  }

  async publish(
    userId: string,
    expectedDraftUpdatedAt?: Date | null,
  ): Promise<SchoolProfileEntity | null> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.portalSchoolProfile.findUnique({
        where: { key: DEFAULT_SCHOOL_PROFILE_KEY },
      })
      if (existing?.draft == null) {
        return null
      }
      if (
        expectedDraftUpdatedAt !== undefined &&
        (existing.draftUpdatedAt?.getTime() ?? null) !==
          (expectedDraftUpdatedAt?.getTime() ?? null)
      ) {
        return null
      }

      const publishedAt = new Date()
      const updated = await tx.portalSchoolProfile.updateMany({
        where: {
          id: existing.id,
          draftUpdatedAt: existing.draftUpdatedAt,
          NOT: { draft: { equals: Prisma.DbNull } },
        },
        data: {
          published: existing.draft,
          draft: Prisma.DbNull,
          publishedAt,
          publishedById: userId,
          draftUpdatedAt: null,
          draftUpdatedById: null,
        },
      })
      if (updated.count === 0) {
        return null
      }

      const row = await tx.portalSchoolProfile.findUniqueOrThrow({
        where: { id: existing.id },
      })
      return toEntity(row)
    })
  }

  async restoreState(
    previous: SchoolProfileEntity,
    expectedPublishedAt: Date | null,
  ): Promise<void> {
    await this.prisma.portalSchoolProfile.updateMany({
      where: {
        id: previous.id,
        publishedAt: expectedPublishedAt,
      },
      data: {
        published:
          previous.published === null
            ? Prisma.DbNull
            : (previous.published as unknown as Prisma.InputJsonValue),
        draft:
          previous.draft === null
            ? Prisma.DbNull
            : (previous.draft as unknown as Prisma.InputJsonValue),
        publishedAt: previous.publishedAt,
        publishedById: previous.publishedById,
        draftUpdatedAt: previous.draftUpdatedAt,
        draftUpdatedById: previous.draftUpdatedById,
      },
    })
  }

  async discardDraft(): Promise<SchoolProfileEntity | null> {
    await this.prisma.portalSchoolProfile.updateMany({
      where: { key: DEFAULT_SCHOOL_PROFILE_KEY },
      data: {
        draft: Prisma.DbNull,
        draftUpdatedAt: null,
        draftUpdatedById: null,
      },
    })
    return this.findDefault()
  }

  async listDraftFileIds(): Promise<string[]> {
    const row = await this.prisma.portalSchoolProfile.findUnique({
      where: { key: DEFAULT_SCHOOL_PROFILE_KEY },
      select: { draft: true },
    })
    if (row?.draft == null) {
      return []
    }
    return extractEditorialFileIds(row.draft)
  }
}
