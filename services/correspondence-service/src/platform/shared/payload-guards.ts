export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isOptionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string'
}

export function isOptionalNumber(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'number'
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function nullableStr(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

export function nullableNum(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}
