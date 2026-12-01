import type { ScaleBand } from '../domain/rapor-format.types.js'

export const RAPOR_FORMAT_SETTINGS_KEY = 'school'

export const DEFAULT_CONDUCT_SCALE: ScaleBand[] = [
  { minScore: 90, letter: 'A', label: 'Sangat Baik' },
  { minScore: 80, letter: 'B', label: 'Baik' },
  { minScore: 70, letter: 'C', label: 'Cukup' },
  { minScore: 0, letter: 'D', label: 'Kurang' },
]

export const RAPOR_FORMAT_SETTINGS_REFUSED_MESSAGE =
  'Only admin can change the rapor format settings'
export const RAPOR_FORMAT_SCALE_INVALID_MESSAGE =
  'A scale must start at 0 and list bands from the highest minimum score down'
