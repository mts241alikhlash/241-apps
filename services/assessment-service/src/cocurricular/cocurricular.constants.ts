export const COCURRICULAR_LEVELS = ['SB', 'B', 'C', 'K'] as const
export type CocurricularLevel = (typeof COCURRICULAR_LEVELS)[number]

export const COCURRICULAR_LEVEL_WORDS: Record<CocurricularLevel, string> = {
  SB: 'sangat baik',
  B: 'baik',
  C: 'cukup',
  K: 'perlu bimbingan',
}

export const COCURRICULAR_DIMENSIONS = [
  { group: 'Panca Cinta', label: 'Cinta Allah dan Rasul-Nya' },
  { group: 'Panca Cinta', label: 'Cinta Ilmu' },
  { group: 'Panca Cinta', label: 'Cinta Lingkungan' },
  { group: 'Panca Cinta', label: 'Cinta Diri dan Sesama' },
  { group: 'Panca Cinta', label: 'Cinta Tanah Air' },
  { group: 'DPL', label: 'Keimanan dan Ketakwaan terhadap Tuhan YME' },
  { group: 'DPL', label: 'Kewargaan' },
  { group: 'DPL', label: 'Penalaran Kritis' },
  { group: 'DPL', label: 'Kreativitas' },
  { group: 'DPL', label: 'Kolaborasi' },
  { group: 'DPL', label: 'Kemandirian' },
  { group: 'DPL', label: 'Kesehatan' },
  { group: 'DPL', label: 'Komunikasi' },
] as const

export const COCURRICULAR_DIMENSION_LABELS: string[] =
  COCURRICULAR_DIMENSIONS.map((d) => d.label)

export const COCURRICULAR_MANAGE_ALL = 'cocurricular-scores.manage-all'
export const COCURRICULAR_MANAGE = 'cocurricular-scores.manage'
