import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import type { DiscountType } from '../../../shared/domain/enums.js'

const PERCENTAGE_FULL_BPS = 10_000n
const CENTS_PER_RUPIAH = 100n
const PERCENTAGE_RUPIAH_DENOMINATOR = PERCENTAGE_FULL_BPS * CENTS_PER_RUPIAH

export interface ConcessionRule {
  discountType: DiscountType
  discountValueCents: bigint
}

export function computeConcessionCents(
  itemAmountCents: bigint,
  concession: ConcessionRule | null,
): bigint {
  if (
    !concession ||
    itemAmountCents <= 0n ||
    concession.discountValueCents <= 0n
  ) {
    return 0n
  }
  if (concession.discountType === 'FIXED_AMOUNT') {
    return concession.discountValueCents > itemAmountCents
      ? itemAmountCents
      : concession.discountValueCents
  }
  if (concession.discountValueCents >= PERCENTAGE_FULL_BPS) {
    return itemAmountCents
  }
  const numerator = itemAmountCents * concession.discountValueCents
  const wholeRupiah = numerator / PERCENTAGE_RUPIAH_DENOMINATOR
  const remainder = numerator % PERCENTAGE_RUPIAH_DENOMINATOR
  const roundedRupiah =
    remainder * 2n >= PERCENTAGE_RUPIAH_DENOMINATOR
      ? wholeRupiah + 1n
      : wholeRupiah
  const discountCents = roundedRupiah * CENTS_PER_RUPIAH
  return discountCents > itemAmountCents ? itemAmountCents : discountCents
}

export function assertValidConcessionRule(input: {
  discountType: DiscountType
  discountValueCents: bigint
  effectiveFrom: Date
  effectiveTo: Date | null
}): void {
  if (input.discountType === 'PERCENTAGE') {
    if (
      input.discountValueCents <= 0n ||
      input.discountValueCents > PERCENTAGE_FULL_BPS
    ) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        'Percentage discount value must be greater than 0 and at most 100',
      )
    }
  } else if (input.discountValueCents <= 0n) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Fixed amount discount value must be greater than zero',
    )
  }

  if (
    input.effectiveTo !== null &&
    input.effectiveTo.getTime() < input.effectiveFrom.getTime()
  ) {
    throw new ApiBadRequestException(
      'INVALID_FEE_CONFIGURATION',
      'Concession effectiveTo must be on or after effectiveFrom',
    )
  }
}
