import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common'
import type { FeePackageRecord } from '../../../domain/entities/fee-config.entity.js'
import {
  assertPackageFeeTypesValid,
  assertValidMaxInstallmentSemesters,
  normalizeAndValidatePackageItems,
} from '../../../domain/policies/fee-config.policy.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface FeePackageItemInput {
  feeTypeId: string
  amountCents: bigint
  sortOrder?: number
}

export interface CreateFeePackageInput {
  code: string
  name: string
  description?: string | null
  maxInstallmentSemesters?: number
  isActive?: boolean
  items: readonly FeePackageItemInput[]
}

@Injectable()
export class CreateFeePackageUseCase {
  constructor(private readonly feeConfigs: IFeeConfigRepository) {}

  async execute(input: CreateFeePackageInput): Promise<FeePackageRecord> {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Fee package code and name are required')
    }

    const maxInstallmentSemesters = input.maxInstallmentSemesters ?? 1
    assertValidMaxInstallmentSemesters(maxInstallmentSemesters)
    const normalizedItems = normalizeAndValidatePackageItems(input.items)

    const [duplicate, feeTypes] = await Promise.all([
      this.feeConfigs.findFeePackageByCode(code),
      this.feeConfigs.findFeeTypesByIds(
        normalizedItems.map((item) => item.feeTypeId),
      ),
    ])

    assertPackageFeeTypesValid(normalizedItems, feeTypes, true)

    if (duplicate) {
      throw new ConflictException(`Fee package code ${code} already exists`)
    }

    return this.feeConfigs.createFeePackage({
      code,
      name,
      description: input.description?.trim() || null,
      maxInstallmentSemesters,
      isActive: input.isActive ?? true,
      items: normalizedItems,
    })
  }
}
