import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  BillingCycle,
  DiscountType,
} from '../../../shared/domain/enums.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../entities/fee-config.entity.js'

export interface ListFeeTypesFilter {
  isActive?: boolean
  fundId?: string
  billingCycle?: BillingCycle
  search?: string
}

export interface CreateFeeTypeRepoInput {
  code: string
  name: string
  fundId: string
  categoryId: string
  receivableCoaId: string
  revenueCoaId: string
  billingCycle: BillingCycle
  defaultAmountCents: bigint
  isActive: boolean
}

export interface UpdateFeeTypeRepoInput {
  code?: string
  name?: string
  fundId?: string
  categoryId?: string
  receivableCoaId?: string
  revenueCoaId?: string
  billingCycle?: BillingCycle
  defaultAmountCents?: bigint
  isActive?: boolean
}

export interface ListFeePackagesFilter {
  isActive?: boolean
  search?: string
}

export interface FeePackageItemRepoInput {
  feeTypeId: string
  amountCents: bigint
  sortOrder: number
}

export interface CreateFeePackageRepoInput {
  code: string
  name: string
  description: string | null
  maxInstallmentSemesters: number
  isActive: boolean
  items: readonly FeePackageItemRepoInput[]
}

export interface UpdateFeePackageRepoInput {
  code?: string
  name?: string
  description?: string | null
  maxInstallmentSemesters?: number
  isActive?: boolean
  items?: readonly FeePackageItemRepoInput[]
}

export interface ListConcessionsFilter {
  userId?: string
  feeTypeId?: string
  isActive?: boolean
}

export interface CreateConcessionRepoInput {
  userId: string
  feeTypeId: string
  discountType: DiscountType
  discountValueCents: bigint
  effectiveFrom: Date
  effectiveTo: Date | null
  reason: string
  isActive: boolean
  approvedBy: string
}

export interface UpdateConcessionRepoInput {
  discountType?: DiscountType
  discountValueCents?: bigint
  effectiveFrom?: Date
  effectiveTo?: Date | null
  reason?: string
  isActive?: boolean
  approvedBy: string
}

export abstract class IFeeConfigRepository {
  abstract listFeeTypes(filter?: ListFeeTypesFilter): Promise<FeeTypeRecord[]>
  abstract findFeeTypeById(
    id: string,
    tx?: LedgerTx,
  ): Promise<FeeTypeRecord | null>
  abstract findFeeTypesByIds(
    ids: readonly string[],
    tx?: LedgerTx,
  ): Promise<FeeTypeRecord[]>
  abstract findFeeTypeByCode(code: string): Promise<FeeTypeRecord | null>
  abstract createFeeType(input: CreateFeeTypeRepoInput): Promise<FeeTypeRecord>
  abstract updateFeeType(
    id: string,
    input: UpdateFeeTypeRepoInput,
  ): Promise<FeeTypeRecord>

  abstract listFeePackages(
    filter?: ListFeePackagesFilter,
  ): Promise<FeePackageRecord[]>
  abstract findFeePackageById(
    id: string,
    tx?: LedgerTx,
  ): Promise<FeePackageRecord | null>
  abstract findFeePackageByCode(code: string): Promise<FeePackageRecord | null>
  abstract createFeePackage(
    input: CreateFeePackageRepoInput,
  ): Promise<FeePackageRecord>
  abstract updateFeePackage(
    id: string,
    input: UpdateFeePackageRepoInput,
  ): Promise<FeePackageRecord>

  abstract listConcessions(
    filter?: ListConcessionsFilter,
  ): Promise<StudentFeeConcessionRecord[]>
  abstract findConcessionById(
    id: string,
  ): Promise<StudentFeeConcessionRecord | null>
  abstract createConcession(
    input: CreateConcessionRepoInput,
  ): Promise<StudentFeeConcessionRecord>
  abstract updateConcession(
    id: string,
    input: UpdateConcessionRepoInput,
  ): Promise<StudentFeeConcessionRecord>
}
