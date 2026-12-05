import { ConflictException } from '@nestjs/common'
import { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  FeePackageItemRecord,
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../../../domain/entities/fee-config.entity.js'
import type {
  ListConcessionsFilter,
  ListFeePackagesFilter,
  ListFeeTypesFilter,
} from '../../../domain/repositories/fee-config.repository.js'

export const FEE_PACKAGE_INCLUDE = {
  items: {
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.FeePackageInclude

export type FeePackageRow = Prisma.FeePackageGetPayload<{
  include: typeof FEE_PACKAGE_INCLUDE
}>

export function toFeeTypeRecord(
  row: Prisma.FeeTypeGetPayload<Record<string, never>>,
): FeeTypeRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    fundId: row.fundId,
    categoryId: row.categoryId,
    receivableCoaId: row.receivableCoaId,
    revenueCoaId: row.revenueCoaId,
    billingCycle: row.billingCycle,
    defaultAmountCents: parseRupiahToCents(row.defaultAmount.toString()),
    isActive: row.isActive,
    deletedAt: row.deletedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function toFeePackageItemRecord(
  row: Prisma.FeePackageItemGetPayload<Record<string, never>>,
): FeePackageItemRecord {
  return {
    id: row.id,
    feePackageId: row.feePackageId,
    feeTypeId: row.feeTypeId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function toFeePackageRecord(row: FeePackageRow): FeePackageRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    maxInstallmentSemesters: row.maxInstallmentSemesters,
    isActive: row.isActive,
    deletedAt: row.deletedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    items: row.items.map(toFeePackageItemRecord),
  }
}

export function toConcessionRecord(
  row: Prisma.StudentFeeConcessionGetPayload<Record<string, never>>,
): StudentFeeConcessionRecord {
  return {
    id: row.id,
    userId: row.userId,
    feeTypeId: row.feeTypeId,
    discountType: row.discountType,
    discountValueCents: parseRupiahToCents(row.discountValue.toString()),
    effectiveFrom: row.effectiveFrom,
    effectiveTo: row.effectiveTo,
    reason: row.reason,
    isActive: row.isActive,
    approvedBy: row.approvedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function buildFeeTypeWhere(
  filter?: ListFeeTypesFilter,
): Prisma.FeeTypeWhereInput {
  const search = filter?.search?.trim()
  return {
    deletedAt: null,
    ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
    ...(filter?.fundId !== undefined && { fundId: filter.fundId }),
    ...(filter?.billingCycle !== undefined && {
      billingCycle: filter.billingCycle,
    }),
    ...(search && {
      OR: [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
}

export function buildFeePackageWhere(
  filter?: ListFeePackagesFilter,
): Prisma.FeePackageWhereInput {
  const search = filter?.search?.trim()
  return {
    deletedAt: null,
    ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
    ...(search && {
      OR: [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
}

export function buildConcessionWhere(
  filter?: ListConcessionsFilter,
): Prisma.StudentFeeConcessionWhereInput {
  return {
    ...(filter?.userId !== undefined && { userId: filter.userId }),
    ...(filter?.feeTypeId !== undefined && { feeTypeId: filter.feeTypeId }),
    ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
  }
}

export function rethrowUniqueCode(error: unknown, entityLabel: string): void {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException(`${entityLabel} code already exists`)
  }
}
