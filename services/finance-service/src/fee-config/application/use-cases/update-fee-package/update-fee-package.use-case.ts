import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import type { FeePackageRecord } from '../../../domain/entities/fee-config.entity.js'
import {
  assertPackageFeeTypesValid,
  assertValidMaxInstallmentSemesters,
  normalizeAndValidatePackageItems,
} from '../../../domain/policies/fee-config.policy.js'
import {
  type FeePackageItemRepoInput,
  IFeeConfigRepository,
} from '../../../domain/repositories/fee-config.repository.js'
import type { FeePackageItemInput } from '../create-fee-package/create-fee-package.use-case.js'

export interface UpdateFeePackageInput {
  code?: string
  name?: string
  description?: string | null
  maxInstallmentSemesters?: number
  isActive?: boolean
  items?: readonly FeePackageItemInput[]
}

@Injectable()
export class UpdateFeePackageUseCase {
  constructor(private readonly feeConfigs: IFeeConfigRepository) {}

  async execute(
    id: string,
    input: UpdateFeePackageInput,
  ): Promise<FeePackageRecord> {
    const existing = await this.feeConfigs.findFeePackageById(id)
    if (!existing) {
      throw new NotFoundException('Fee package not found')
    }

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Fee package code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Fee package name cannot be empty')
    }

    if (input.maxInstallmentSemesters !== undefined) {
      assertValidMaxInstallmentSemesters(input.maxInstallmentSemesters)
    }

    let normalizedItems: FeePackageItemRepoInput[] | undefined
    if (input.items !== undefined) {
      normalizedItems = normalizeAndValidatePackageItems(input.items)
      const feeTypes = await this.feeConfigs.findFeeTypesByIds(
        normalizedItems.map((item) => item.feeTypeId),
      )
      assertPackageFeeTypesValid(normalizedItems, feeTypes, true)
    } else if (input.isActive === true && !existing.isActive) {
      const feeTypes = await this.feeConfigs.findFeeTypesByIds(
        existing.items.map((item) => item.feeTypeId),
      )
      assertPackageFeeTypesValid(existing.items, feeTypes, true)
    }

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.feeConfigs.findFeePackageByCode(code)
      if (duplicate) {
        throw new ConflictException(`Fee package code ${code} already exists`)
      }
    }

    const description =
      input.description === undefined
        ? undefined
        : input.description === null
          ? null
          : input.description.trim() || null

    return this.feeConfigs.updateFeePackage(id, {
      code,
      name,
      description,
      maxInstallmentSemesters: input.maxInstallmentSemesters,
      isActive: input.isActive,
      items: normalizedItems,
    })
  }
}
