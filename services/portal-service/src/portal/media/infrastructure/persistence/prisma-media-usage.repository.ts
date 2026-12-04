import { Injectable } from '@nestjs/common'
import { ContentStatus, Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  IMediaUsageRepository,
  MediaUsageInput,
  MediaUsageOwner,
  MediaUsageOwnerColumn,
} from '../../domain/interfaces/media-usage-repository.interface.js'

function visibleOwnerFilter(now: Date) {
  return {
    deletedAt: null,
    status: { in: [ContentStatus.SCHEDULED, ContentStatus.PUBLISHED] },
    publishedAt: { not: null, lte: now },
  } satisfies Prisma.PostWhereInput
}

@Injectable()
export class PrismaMediaUsageRepository extends IMediaUsageRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async replaceForOwner(
    column: MediaUsageOwnerColumn,
    ownerId: string,
    usages: MediaUsageInput[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.portalMediaUsage.deleteMany({ where: { [column]: ownerId } }),
      this.prisma.portalMediaUsage.createMany({
        data: usages.map((usage) => ({
          fileId: usage.fileId,
          kind: usage.kind,
          postId: usage.postId ?? null,
          agendaId: usage.agendaId ?? null,
          albumId: usage.albumId ?? null,
          pageId: usage.pageId ?? null,
          profileId: usage.profileId ?? null,
        })),
      }),
    ])
  }

  async isPubliclyReferenced(
    fileId: string,
    now: Date = new Date(),
  ): Promise<boolean> {
    const match = await this.prisma.portalMediaUsage.findFirst({
      where: {
        fileId,
        OR: [
          { post: visibleOwnerFilter(now) },
          { profile: { published: { not: Prisma.AnyNull } } },
        ],
      },
      select: { id: true },
    })
    return match !== null
  }

  async findOwners(
    fileId: string,
    now: Date = new Date(),
  ): Promise<MediaUsageOwner[]> {
    const rows = await this.prisma.portalMediaUsage.findMany({
      where: { fileId },
      select: {
        kind: true,
        postId: true,
        post: {
          select: {
            id: true,
            title: true,
            status: true,
            publishedAt: true,
            deletedAt: true,
          },
        },
        profileId: true,
        profile: {
          select: {
            id: true,
            published: true,
          },
        },
      },
    })

    const owners: MediaUsageOwner[] = []
    for (const row of rows) {
      if (row.post !== null) {
        owners.push({
          kind: row.kind,
          ownerType: 'post',
          ownerId: row.post.id,
          title: row.post.title,
          isPublic:
            row.post.deletedAt === null &&
            (row.post.status === ContentStatus.PUBLISHED ||
              row.post.status === ContentStatus.SCHEDULED) &&
            row.post.publishedAt !== null &&
            row.post.publishedAt <= now,
        })
      }
      if (row.profile !== null) {
        owners.push({
          kind: row.kind,
          ownerType: 'profile',
          ownerId: row.profile.id,
          title: 'Profil Madrasah',
          isPublic: row.profile.published !== null,
        })
      }
    }

    return owners
  }

  async countUsagesForFile(fileId: string): Promise<number> {
    return this.prisma.portalMediaUsage.count({ where: { fileId } })
  }
}
