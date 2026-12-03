import type { z } from 'zod'

const REQUIRED = 'Wajib diisi'

export const indonesianErrorMap: z.core.$ZodErrorMap = (issue) => {
  switch (issue.code) {
    case 'invalid_type':
      return issue.input === undefined || issue.input === null
        ? REQUIRED
        : 'Isian tidak valid'
    case 'too_small':
      if (issue.origin === 'string') {
        return Number(issue.minimum) <= 1
          ? REQUIRED
          : `Minimal ${String(issue.minimum)} karakter`
      }
      if (issue.origin === 'array' && Number(issue.minimum) <= 1) {
        return REQUIRED
      }
      return `Minimal ${String(issue.minimum)}`
    case 'too_big':
      return issue.origin === 'string'
        ? `Maksimal ${String(issue.maximum)} karakter`
        : `Maksimal ${String(issue.maximum)}`
    case 'invalid_format':
      return issue.format === 'email'
        ? 'Format email tidak valid'
        : 'Isian tidak valid'
    case 'invalid_value':
      return 'Pilihan tidak valid'
    default:
      return undefined
  }
}
