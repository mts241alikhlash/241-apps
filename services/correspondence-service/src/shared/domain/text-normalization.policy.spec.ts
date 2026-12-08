import { BadRequestException } from '@nestjs/common'
import {
  normalizeNullableText,
  requireNonBlankText,
} from './text-normalization.policy.js'

describe('text-normalization policy', () => {
  it('trims valid strings and rejects null, non-string, or blank inputs in requireNonBlankText', () => {
    expect(requireNonBlankText('  MTs-241  ', 'Kode lembaga')).toBe('MTs-241')
    expect(() => requireNonBlankText('   ', 'Kode lembaga')).toThrow(
      BadRequestException,
    )
    expect(() => requireNonBlankText(null, 'Kode lembaga')).toThrow(
      BadRequestException,
    )
    expect(() => requireNonBlankText(123, 'Kode lembaga')).toThrow(
      BadRequestException,
    )
  })

  it('normalizes undefined, null, blank, and padded strings in normalizeNullableText', () => {
    expect(normalizeNullableText(undefined)).toBeUndefined()
    expect(normalizeNullableText(null)).toBeNull()
    expect(normalizeNullableText('   ')).toBeNull()
    expect(normalizeNullableText('  022-123  ')).toBe('022-123')
  })
})
