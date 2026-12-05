import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../../../domain/entities/fee-config.entity.js'
import {
  type CreateConcessionRepoInput,
  type CreateFeePackageRepoInput,
  type CreateFeeTypeRepoInput,
  IFeeConfigRepository,
  type ListConcessionsFilter,
  type ListFeePackagesFilter,
  type ListFeeTypesFilter,
  type UpdateConcessionRepoInput,
  type UpdateFeePackageRepoInput,
  type UpdateFeeTypeRepoInput,
} from '../../../domain/repositories/fee-config.repository.js'
import {
  buildConcessionWhere,
  buildFeePackageWhere,
  buildFeeTypeWhere,
  FEE_PACKAGE_INCLUDE,
  toConcessionRecord,
  toFeePackageRecord,
  toFeeTypeRecord,
} from './prisma-fee-config.mapper.js'
import {
  insertConcession,
  insertFeePackage,
  insertFeeType,
  patchConcession,
  patchFeePackage,
  patchFeeType,
} from './prisma-fee-config.writer.js'

@Injectable()
export class PrismaFeeConfigRepository extends IFeeConfigRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async listFeeTypes(filter?: ListFeeTypesFilter): Promise<FeeTypeRecord[]> {
    const rows = await this.prisma.feeType.findMany({
      where: buildFeeTypeWhere(filter),
      orderBy: [{ code: 'asc' }],
    })
    return rows.map(toFeeTypeRecord)
  }

  async findFeeTypeById(
    id: string,
    tx?: LedgerTx,
  ): Promise<FeeTypeRecord | null> {
    const row = await this.client(tx).feeType.findFirst({
      where: { id, deletedAt: null },
    })
    return row ? toFeeTypeRecord(row) : null
  }

  async findFeeTypesByIds(
    ids: readonly string[],
    tx?: LedgerTx,
  ): Promise<FeeTypeRecord[]> {
    const unique = [...new Set(ids)]
    if (unique.length === 0) return []
    const rows = await this.client(tx).feeType.findMany({
      where: { id: { in: unique }, deletedAt: null },
    })
    return rows.map(toFeeTypeRecord)
  }

  async findFeeTypeByCode(code: string): Promise<FeeTypeRecord | null> {
    const row = await this.prisma.feeType.findFirst({
      where: { code, deletedAt: null },
    })
    return row ? toFeeTypeRecord(row) : null
  }

  async createFeeType(input: CreateFeeTypeRepoInput): Promise<FeeTypeRecord> {
    return insertFeeType(this.prisma, input)
  }

  async updateFeeType(
    id: string,
    input: UpdateFeeTypeRepoInput,
  ): Promise<FeeTypeRecord> {
    return patchFeeType(this.prisma, id, input)
  }

  async listFeePackages(
    filter?: ListFeePackagesFilter,
  ): Promise<FeePackageRecord[]> {
    const rows = await this.prisma.feePackage.findMany({
      where: buildFeePackageWhere(filter),
      orderBy: [{ code: 'asc' }],
      include: FEE_PACKAGE_INCLUDE,
    })
    return rows.map(toFeePackageRecord)
  }

  async findFeePackageById(
    id: string,
    tx?: LedgerTx,
  ): Promise<FeePackageRecord | null> {
    const row = await this.client(tx).feePackage.findFirst({
      where: { id, deletedAt: null },
      include: FEE_PACKAGE_INCLUDE,
    })
    return row ? toFeePackageRecord(row) : null
  }

  async findFeePackageByCode(code: string): Promise<FeePackageRecord | null> {
    const row = await this.prisma.feePackage.findFirst({
      where: { code, deletedAt: null },
      include: FEE_PACKAGE_INCLUDE,
    })
    return row ? toFeePackageRecord(row) : null
  }

  async createFeePackage(
    input: CreateFeePackageRepoInput,
  ): Promise<FeePackageRecord> {
    return insertFeePackage(this.prisma, input)
  }

  async updateFeePackage(
    id: string,
    input: UpdateFeePackageRepoInput,
  ): Promise<FeePackageRecord> {
    return patchFeePackage(this.prisma, id, input)
  }

  async listConcessions(
    filter?: ListConcessionsFilter,
  ): Promise<StudentFeeConcessionRecord[]> {
    const rows = await this.prisma.studentFeeConcession.findMany({
      where: buildConcessionWhere(filter),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    })
    return rows.map(toConcessionRecord)
  }

  async findConcessionById(
    id: string,
  ): Promise<StudentFeeConcessionRecord | null> {
    const row = await this.prisma.studentFeeConcession.findUnique({
      where: { id },
    })
    return row ? toConcessionRecord(row) : null
  }

  async createConcession(
    input: CreateConcessionRepoInput,
  ): Promise<StudentFeeConcessionRecord> {
    return insertConcession(this.prisma, input)
  }

  async updateConcession(
    id: string,
    input: UpdateConcessionRepoInput,
  ): Promise<StudentFeeConcessionRecord> {
    return patchConcession(this.prisma, id, input)
  }

  private client(tx?: LedgerTx): Prisma.TransactionClient | PrismaService {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }
}
