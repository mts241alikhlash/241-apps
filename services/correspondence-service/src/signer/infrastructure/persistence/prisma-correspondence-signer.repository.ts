import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { CorrespondenceSignerRecord } from '../../domain/entities/correspondence-signer.entity.js'
import {
  type CreateCorrespondenceSignerRepoInput,
  ICorrespondenceSignerRepository,
  type UpdateCorrespondenceSignerRepoInput,
} from '../../domain/repositories/correspondence-signer.repository.js'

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
        await tx.correspondenceSigner.updateMany({
          where: { id: { not: id }, deletedAt: null, isDefault: true },
          data: { isDefault: false },
        })
      }

      return tx.correspondenceSigner.update({
        where: { id },
        data: {
          ...(input.employeeId !== undefined && {
            employeeId: input.employeeId,
          }),
          ...(input.userId !== undefined && { userId: input.userId }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.title !== undefined && { title: input.title }),
          ...(input.nip !== undefined && { nip: input.nip }),
          ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        },
      })
    })
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.correspondenceSigner.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        isDefault: false,
      },
    })
  }

  async setSignatureKey(
    id: string,
    key: string,
  ): Promise<CorrespondenceSignerRecord> {
    return this.prisma.correspondenceSigner.update({
      where: { id },
      data: { signatureStorageKey: key },
    })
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
