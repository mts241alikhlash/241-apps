import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import {
  assertValidConcessionRule,
  computeConcessionCents,
} from './concession.policy.js'

describe('concession.policy', () => {
  describe('computeConcessionCents', () => {
    it('returns 0n when concession is null or item amount is non-positive', () => {
      expect(computeConcessionCents(150_000_00n, null)).toBe(0n)
      expect(
        computeConcessionCents(0n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
        }),
      ).toBe(0n)
      expect(
        computeConcessionCents(-500n, {
          discountType: 'FIXED_AMOUNT',
          discountValueCents: 500n,
        }),
      ).toBe(0n)
    })

    it('returns full itemAmountCents when PERCENTAGE is 100', () => {
      expect(
        computeConcessionCents(150_000_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
        }),
      ).toBe(150_000_00n)

      expect(
        computeConcessionCents(10_050n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
        }),
      ).toBe(10_050n)
    })

    it('rounds PERCENTAGE 50 on 150001 rupiah using HALF_UP_RUPIAH', () => {
      expect(
        computeConcessionCents(150_001_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 50_00n,
        }),
      ).toBe(75_001_00n)

      expect(
        computeConcessionCents(150_001_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 49_00n,
        }),
      ).toBe(73_500_00n)

      expect(
        computeConcessionCents(100_000_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 12_50n,
        }),
      ).toBe(12_500_00n)

      expect(
        computeConcessionCents(1_000_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 12_55n,
        }),
      ).toBe(126_00n)

      expect(
        computeConcessionCents(1_000_00n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 12_54n,
        }),
      ).toBe(125_00n)

      expect(
        computeConcessionCents(99n, {
          discountType: 'PERCENTAGE',
          discountValueCents: 99_00n,
        }),
      ).toBe(99n)
    })

    it('caps FIXED_AMOUNT at itemAmountCents so net amount is never negative', () => {
      expect(
        computeConcessionCents(100_000_00n, {
          discountType: 'FIXED_AMOUNT',
          discountValueCents: 150_000_00n,
        }),
      ).toBe(100_000_00n)

      expect(
        computeConcessionCents(100_000_00n, {
          discountType: 'FIXED_AMOUNT',
          discountValueCents: 40_000_00n,
        }),
      ).toBe(40_000_00n)
    })
  })

  describe('assertValidConcessionRule', () => {
    const start = new Date('2026-12-01T00:00:00.000Z')

    it('accepts valid percentage, fixed amount, null effectiveTo, and equal effectiveTo', () => {
      expect(() =>
        assertValidConcessionRule({
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
          effectiveFrom: start,
          effectiveTo: null,
        }),
      ).not.toThrow()

      expect(() =>
        assertValidConcessionRule({
          discountType: 'FIXED_AMOUNT',
          discountValueCents: 50_000_00n,
          effectiveFrom: start,
          effectiveTo: start,
        }),
      ).not.toThrow()
    })

    it('rejects out-of-range percentage, non-positive fixed amount, and inverted dates', () => {
      expect(() =>
        assertValidConcessionRule({
          discountType: 'PERCENTAGE',
          discountValueCents: 0n,
          effectiveFrom: start,
          effectiveTo: null,
        }),
      ).toThrow(ApiBadRequestException)

      expect(() =>
        assertValidConcessionRule({
          discountType: 'PERCENTAGE',
          discountValueCents: 100_01n,
          effectiveFrom: start,
          effectiveTo: null,
        }),
      ).toThrow(ApiBadRequestException)

      expect(() =>
        assertValidConcessionRule({
          discountType: 'FIXED_AMOUNT',
          discountValueCents: 0n,
          effectiveFrom: start,
          effectiveTo: null,
        }),
      ).toThrow(ApiBadRequestException)

      expect(() =>
        assertValidConcessionRule({
          discountType: 'PERCENTAGE',
          discountValueCents: 50_00n,
          effectiveFrom: start,
          effectiveTo: new Date('2026-11-30T00:00:00.000Z'),
        }),
      ).toThrow(ApiBadRequestException)
    })
  })
})
