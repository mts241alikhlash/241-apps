import { randomUUID } from 'node:crypto'
import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import {
  assertDefaultRequiresActive,
  type CorrespondenceSignerRecord,
} from '../../domain/entities/correspondence-signer.entity.js'
import {
  type CreateCorrespondenceSignerRepoInput,
  ICorrespondenceSignerRepository,
  type UpdateCorrespondenceSignerRepoInput,
} from '../../domain/repositories/correspondence-signer.repository.js'

const SIGNER_DEFAULT_LOCK_KEY = 'correspondence_signer:default'

function isPrismaNotFoundError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  )
}

@Injectable()
export class PrismaCorrespondenceSignerRepository extends ICorrespondenceSignerRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(
    includeInactive = false,
  ): Promise<CorrespondenceSignerRecord[]> {
    return this.prisma.correspondenceSigner.findMany({
      where: {
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [
        { isDefault: 'desc' },
        { isActive: 'desc' },
        { name: 'asc' },
        { id: 'asc' },
      ],
    })
  }

  async findById(id: string): Promise<CorrespondenceSignerRecord | null> {
    return this.prisma.correspondenceSigner.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async create(
    input: CreateCorrespondenceSignerRepoInput,
  ): Promise<CorrespondenceSignerRecord> {
    return this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${SIGNER_DEFAULT_LOCK_KEY}))`
        await tx.correspondenceSigner.updateMany({
          where: { deletedAt: null, isDefault: true },
          data: { isDefault: false },
        })
      }

      return tx.correspondenceSigner.create({
        data: {
          id: randomUUID(),
          employeeId: input.employeeId,
          userId: input.userId,
          name: input.name,
          title: input.title,
          nip: input.nip,
          isDefault: input.isDefault,
          isActive: input.isActive,
        },
      })
    })
  }

  async update(
    id: string,
    input: UpdateCorrespondenceSignerRepoInput,
  ): Promise<CorrespondenceSignerRecord> {
    return this.prisma.$transaction(async (tx) => {
      if (input.isDefault === true) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${SIGNER_DEFAULT_LOCK_KEY}))`
      }

      const current = await tx.correspondenceSigner.findFirst({
        where: { id, deletedAt: null },
      })
      if (!current) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }

      const nextIsActive = input.isActive ?? current.isActive
      const nextIsDefault =
        input.isActive === false &&
        current.isDefault &&
        input.isDefault === undefined
          ? false
          : input.isDefault

      assertDefaultRequiresActive(
        nextIsDefault ?? current.isDefault,
        nextIsActive,
      )

      if (nextIsDefault === true) {
        await tx.correspondenceSigner.updateMany({
          where: { id: { not: id }, deletedAt: null, isDefault: true },
          data: { isDefault: false },
        })
      }

      try {
        return await tx.correspondenceSigner.update({
          where: { id, deletedAt: null },
          data: {
            ...(input.employeeId !== undefined && {
              employeeId: input.employeeId,
            }),
            ...(input.userId !== undefined && { userId: input.userId }),
            ...(input.name !== undefined && { name: input.name }),
            ...(input.title !== undefined && { title: input.title }),
            ...(input.nip !== undefined && { nip: input.nip }),
            ...(nextIsDefault !== undefined && { isDefault: nextIsDefault }),
            ...(input.isActive !== undefined && { isActive: input.isActive }),
          },
        })
      } catch (error: unknown) {
        if (isPrismaNotFoundError(error)) {
          throw new NotFoundException('Penandatangan tidak ditemukan')
        }
        throw error
      }
    })
  }

  async softDelete(id: string): Promise<void> {
    try {
      await this.prisma.correspondenceSigner.update({
        where: { id, deletedAt: null },
        data: {
          deletedAt: new Date(),
          isActive: false,
          isDefault: false,
        },
      })
    } catch (error: unknown) {
      if (isPrismaNotFoundError(error)) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }
      throw error
    }
  }

  async setSignatureKey(
    id: string,
    key: string,
  ): Promise<CorrespondenceSignerRecord> {
    try {
      return await this.prisma.correspondenceSigner.update({
        where: { id, deletedAt: null },
        data: { signatureStorageKey: key },
      })
    } catch (error: unknown) {
      if (isPrismaNotFoundError(error)) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }
      throw error
    }
  }

  async isStorageKeyReferencedBySnapshot(storageKey: string): Promise<boolean> {
    const count = await this.prisma.outgoingLetter.count({
      where: {
        deletedAt: null,
        signerSnapshot: {
          path: ['signatureStorageKey'],
          equals: storageKey,
        },
      },
    })
    return count > 0
  }
}
