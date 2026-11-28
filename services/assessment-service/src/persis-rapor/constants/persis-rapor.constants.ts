import type { RaporGroupCode, ScaleBand } from '../domain/persis-rapor.types.js'

export const PERSIS_RAPOR_SETTINGS_KEY = 'school'

export const DEFAULT_SUBJECT_SCALE: ScaleBand[] = [
  { minScore: 86, letter: 'A', label: 'Baik Sekali' },
  { minScore: 76, letter: 'B', label: 'Baik' },
  { minScore: 70, letter: 'C', label: 'Cukup' },
  { minScore: 0, letter: 'D', label: 'Kurang' },
]

export const DEFAULT_CONDUCT_SCALE: ScaleBand[] = [
  { minScore: 95, letter: 'A', label: 'Sangat Baik dan Sempurna' },
  { minScore: 90, letter: 'A', label: 'Baik dan Sempurna' },
  { minScore: 86, letter: 'A', label: 'Baik Sekali' },
  { minScore: 80, letter: 'B', label: 'Baik' },
  { minScore: 76, letter: 'B', label: 'Cukup Baik' },
  { minScore: 71, letter: 'C', label: 'Sangat Cukup' },
  { minScore: 66, letter: 'C', label: 'Cukup' },
  { minScore: 60, letter: 'C', label: 'Cukup Sedang' },
  { minScore: 56, letter: 'D', label: 'Kurang' },
  { minScore: 0, letter: 'D', label: 'Sangat Kurang' },
]

export const RAPOR_GROUP_HEADINGS: Record<RaporGroupCode, string> = {
  SHARIAH: "A. Al-Ulum Asy-Syar'iyyah",
  HUMANITIES: 'B. Al-Ulum Al-Insaniyah',
  NATURAL_SCIENCES: 'C. Al-Ulum Al-Kauniyah',
  FLAGSHIP_PROGRAM: 'D. Program Unggulan',
}

export const PERSIS_RAPOR_SETTINGS_REFUSED_MESSAGE =
  'Only admin can change the Persis rapor settings'
export const PERSIS_RAPOR_SCALE_INVALID_MESSAGE =
  'A scale must start at 0 and list bands from the highest minimum score down'
