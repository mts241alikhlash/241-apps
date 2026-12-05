import { randomUUID } from 'node:crypto'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../../../domain/entities/fee-config.entity.js'
import type {
  CreateConcessionRepoInput,
  CreateFeePackageRepoInput,
  CreateFeeTypeRepoInput,
  UpdateConcessionRepoInput,
  UpdateFeePackageRepoInput,
  UpdateFeeTypeRepoInput,
} from '../../../domain/repositories/fee-config.repository.js'
import {
  FEE_PACKAGE_INCLUDE,
  rethrowUniqueCode,
  toConcessionRecord,
  toFeePackageRecord,
  toFeeTypeRecord,
} from './prisma-fee-config.mapper.js'

export async function insertFeeType(
  prisma: PrismaService,
  input: CreateFeeTypeRepoInput,
): Promise<FeeTypeRecord> {
  try {
    const row = await prisma.feeType.create({
      data: {
        id: randomUUID(),
        code: input.code,
        name: input.name,
        fundId: input.fundId,
        categoryId: input.categoryId,
        receivableCoaId: input.receivableCoaId,
        revenueCoaId: input.revenueCoaId,
        billingCycle: input.billingCycle,
        defaultAmount: centsToDecimalString(input.defaultAmountCents),
        isActive: input.isActive,
      },
    })
    return toFeeTypeRecord(row)
  } catch (error: unknown) {
    rethrowUniqueCode(error, 'Fee type')
    throw error
  }
}

export async function patchFeeType(
  prisma: PrismaService,
  id: string,
  input: UpdateFeeTypeRepoInput,
): Promise<FeeTypeRecord> {
  try {
    const row = await prisma.feeType.update({
      where: { id },
      data: {
        ...(input.code !== undefined && { code: input.code }),
        ...(input.name !== undefined && { name: input.name }),
        ...(input.fundId !== undefined && { fundId: input.fundId }),
        ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
        ...(input.receivableCoaId !== undefined && {
          receivableCoaId: input.receivableCoaId,
        }),
        ...(input.revenueCoaId !== undefined && {
          revenueCoaId: input.revenueCoaId,
        }),
        ...(input.billingCycle !== undefined && {
          billingCycle: input.billingCycle,
        }),
        ...(input.defaultAmountCents !== undefined && {
          defaultAmount: centsToDecimalString(input.defaultAmountCents),
        }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    })
    return toFeeTypeRecord(row)
  } catch (error: unknown) {
    if (input.code !== undefined) rethrowUniqueCode(error, 'Fee type')
    throw error
  }
}

export async function insertFeePackage(
  prisma: PrismaService,
  input: CreateFeePackageRepoInput,
): Promise<FeePackageRecord> {
  try {
    const row = await prisma.feePackage.create({
      data: {
        id: randomUUID(),
        code: input.code,
        name: input.name,
        description: input.description,
        maxInstallmentSemesters: input.maxInstallmentSemesters,
        isActive: input.isActive,
        items: {
          create: input.items.map((item) => ({
            id: randomUUID(),
            feeTypeId: item.feeTypeId,
            amount: centsToDecimalString(item.amountCents),
            sortOrder: item.sortOrder,
          })),
        },
      },
      include: FEE_PACKAGE_INCLUDE,
    })
    return toFeePackageRecord(row)
  } catch (error: unknown) {
    rethrowUniqueCode(error, 'Fee package')
    throw error
  }
}

export async function patchFeePackage(
  prisma: PrismaService,
  id: string,
  input: UpdateFeePackageRepoInput,
): Promise<FeePackageRecord> {
  try {
    return await prisma.$transaction(async (tx) => {
      if (input.items !== undefined) {
        await tx.feePackageItem.deleteMany({ where: { feePackageId: id } })
      }
      const row = await tx.feePackage.update({
        where: { id },
        data: {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && {
            description: input.description,
          }),
          ...(input.maxInstallmentSemesters !== undefined && {
            maxInstallmentSemesters: input.maxInstallmentSemesters,
          }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
          ...(input.items !== undefined && {
            items: {
              create: input.items.map((item) => ({
                id: randomUUID(),
                feeTypeId: item.feeTypeId,
                amount: centsToDecimalString(item.amountCents),
                sortOrder: item.sortOrder,
              })),
            },
          }),
        },
        include: FEE_PACKAGE_INCLUDE,
      })
      return toFeePackageRecord(row)
    })
  } catch (error: unknown) {
    if (input.code !== undefined) rethrowUniqueCode(error, 'Fee package')
    throw error
  }
}

export async function insertConcession(
  prisma: PrismaService,
  input: CreateConcessionRepoInput,
): Promise<StudentFeeConcessionRecord> {
  const row = await prisma.studentFeeConcession.create({
    data: {
      id: randomUUID(),
      userId: input.userId,
      feeTypeId: input.feeTypeId,
      discountType: input.discountType,
      discountValue: centsToDecimalString(input.discountValueCents),
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo,
      reason: input.reason,
      isActive: input.isActive,
      approvedBy: input.approvedBy,
    },
  })
  return toConcessionRecord(row)
}

export async function patchConcession(
  prisma: PrismaService,
  id: string,
  input: UpdateConcessionRepoInput,
): Promise<StudentFeeConcessionRecord> {
  const row = await prisma.studentFeeConcession.update({
    where: { id },
    data: {
      ...(input.discountType !== undefined && {
        discountType: input.discountType,
      }),
      ...(input.discountValueCents !== undefined && {
        discountValue: centsToDecimalString(input.discountValueCents),
      }),
      ...(input.effectiveFrom !== undefined && {
        effectiveFrom: input.effectiveFrom,
      }),
      ...(input.effectiveTo !== undefined && {
        effectiveTo: input.effectiveTo,
      }),
      ...(input.reason !== undefined && { reason: input.reason }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      approvedBy: input.approvedBy,
    },
  })
  return toConcessionRecord(row)
}
