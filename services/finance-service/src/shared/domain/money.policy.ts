import { BadRequestException } from '@nestjs/common'

const DECIMAL_PATTERN = /^([+-])?(\d+)(?:\.(\d+))?$/
const SCIENTIFIC_PATTERN = /^([+-])?(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/

function expandScientific(raw: string): string {
  const match = SCIENTIFIC_PATTERN.exec(raw)
  if (!match) return raw
  const sign = match[1] === '-' ? '-' : ''
  const intPart = match[2]
  const fracPart = match[3] ?? ''
  const exponent = Number(match[4])
  const digits = `${intPart}${fracPart}`
  const decimalIndex = intPart.length + exponent
  if (decimalIndex <= 0) {
    return `${sign}0.${'0'.repeat(-decimalIndex)}${digits}`
  }
  if (decimalIndex >= digits.length) {
    return `${sign}${digits}${'0'.repeat(decimalIndex - digits.length)}`
  }
  return `${sign}${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`
}

function parseDecimalParts(value: string | number): {
  negative: boolean
  whole: string
  fraction: string
} {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new BadRequestException('Invalid monetary amount')
    }
  }
  const raw =
    typeof value === 'number' ? expandScientific(String(value)) : value.trim()
  const match = DECIMAL_PATTERN.exec(raw)
  if (!match) {
    throw new BadRequestException('Invalid monetary amount')
  }
  return {
    negative: match[1] === '-',
    whole: match[2],
    fraction: match[3] ?? '',
  }
}

export function parseRupiahToCents(value: string | number): bigint {
  const { negative, whole, fraction } = parseDecimalParts(value)
  if (fraction.length > 2) {
    throw new BadRequestException(
      'Amount cannot have more than 2 decimal places',
    )
  }
  const centsMagnitude = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  return negative && centsMagnitude !== 0n ? -centsMagnitude : centsMagnitude
}

export function centsToDecimalString(cents: bigint): string {
  const sign = cents < 0n ? '-' : ''
  const abs = cents < 0n ? -cents : cents
  const whole = abs / 100n
  const frac = (abs % 100n).toString().padStart(2, '0')
  return `${sign}${whole.toString()}.${frac}`
}

export function centsToNumber(cents: bigint): number {
  return Number(centsToDecimalString(cents))
}

export function roundHalfUpRupiah(value: string | number): bigint {
  const { negative, whole, fraction } = parseDecimalParts(value)
  const base = BigInt(whole)
  const shouldRoundUp = fraction.length > 0 && Number(fraction[0]) >= 5
  const rounded = shouldRoundUp ? base + 1n : base
  return negative && rounded !== 0n ? -rounded : rounded
}

export function sumCents(values: readonly bigint[]): bigint {
  return values.reduce((acc, current) => acc + current, 0n)
}

export function assertPositiveCents(cents: bigint, field: string): void {
  if (cents <= 0n) {
    throw new BadRequestException(`${field} must be greater than zero`)
  }
}
