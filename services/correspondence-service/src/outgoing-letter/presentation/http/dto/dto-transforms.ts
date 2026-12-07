import type { TransformFnParams } from 'class-transformer'

export function emptyToNull({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return null
  }
  return value
}

export function emptyToUndefined({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }
  return value
}

export function optionalIntFromTransform(params: TransformFnParams): unknown {
  const source = params.obj as Record<string, unknown> | undefined
  const raw =
    source && typeof params.key === 'string' ? source[params.key] : undefined
  if (raw === undefined) {
    return undefined
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    return trimmed === '' ? undefined : Number(trimmed)
  }
  return raw
}
