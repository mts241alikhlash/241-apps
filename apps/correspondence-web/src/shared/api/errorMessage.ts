import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'

const GENERIC_ENGLISH_MESSAGES = new Set([
  'conflict',
  'bad request',
  'forbidden',
  'not found',
  'internal server error',
])

const GENERIC_409_FALLBACK =
  'Terjadi konflik data. Periksa kembali kode atau nomor urut yang dimasukkan.'

export interface ExtractErrorOptions {
  conflictFallback?: string
}

export function extractCorrespondenceError(
  error: unknown,
  fallback: string,
  options: ExtractErrorOptions = {},
): string {
  const shape = error as {
    code?: string
    message?: string
    response?: {
      status?: number
      data?: { code?: string; message?: string | string[] }
    }
  }
  const status = shape?.response?.status
  const raw = shape?.response?.data?.message

  if (Array.isArray(raw) && raw.length > 0) {
    return raw.join(', ')
  }

  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim()
    const lower = trimmed.toLowerCase()
    if (status === 409 && GENERIC_ENGLISH_MESSAGES.has(lower)) {
      return options.conflictFallback ?? GENERIC_409_FALLBACK
    }
    const translated = getIndonesianErrorMessage(error, '')
    if (translated && !isGenericStatusMessage(translated, status)) {
      return translated
    }
    if (!GENERIC_ENGLISH_MESSAGES.has(lower)) {
      return trimmed
    }
  }

  if (status === 409) {
    return options.conflictFallback ?? GENERIC_409_FALLBACK
  }

  return getIndonesianErrorMessage(error, fallback)
}

function isGenericStatusMessage(
  translated: string,
  status: number | undefined,
): boolean {
  if (
    status === 409 &&
    translated === 'Data tersebut sudah ada atau konflik dengan data lain.'
  ) {
    return true
  }
  return false
}
