import type {
  BillingCycle,
  DiscountType,
} from '../../../shared/domain/enums.js'

export interface FeeTypeRecord {
  id: string
  code: string
  name: string
  fundId: string
  categoryId: string
  receivableCoaId: string
  revenueCoaId: string
  billingCycle: BillingCycle
  defaultAmountCents: bigint
  isActive: boolean
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface FeePackageItemRecord {
  id: string
  feePackageId: string
  feeTypeId: string
  amountCents: bigint
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export interface FeePackageRecord {
  id: string
  code: string
  name: string
  description: string | null
  maxInstallmentSemesters: number
  isActive: boolean
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
  items: FeePackageItemRecord[]
}

export interface StudentFeeConcessionRecord {
  id: string
  userId: string
  feeTypeId: string
  discountType: DiscountType
  discountValueCents: bigint
  effectiveFrom: Date
  effectiveTo: Date | null
  reason: string
  isActive: boolean
  approvedBy: string
  createdAt: Date
  updatedAt: Date
}
