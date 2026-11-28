export const PREDICATE_LETTERS = ['A', 'B', 'C', 'D'] as const
export type PredicateLetter = (typeof PREDICATE_LETTERS)[number]

export const KENAIKAN_STATUSES = ['NAIK', 'TINGGAL'] as const
export type KenaikanStatus = (typeof KENAIKAN_STATUSES)[number]

export const PERSONALITY_FIELDS = [
  'kelakuanIbadah',
  'kelakuanAkhlaq',
  'kerajinan',
  'kedisiplinan',
  'kerapihan',
  'kebersihan',
] as const
export type PersonalityField = (typeof PERSONALITY_FIELDS)[number]

export interface Extracurricular {
  name: string
  score: number | null
  predicate: PredicateLetter | null
}

export type Personality = Record<PersonalityField, PredicateLetter | null>

export interface HomeroomRecordValues extends Personality {
  extracurriculars: Extracurricular[]
  sakit: number | null
  ijin: number | null
  alpa: number | null
  catatanWaliKelas: string | null
  kenaikanStatus: KenaikanStatus | null
  kenaikanTarget: string | null
}

export interface HomeroomRecordEntity extends HomeroomRecordValues {
  enrollmentId: string
}

export interface AbsenceTotals {
  sakit: number
  ijin: number
  alpa: number
}

export function emptyHomeroomRecordValues(): HomeroomRecordValues {
  return {
    extracurriculars: [],
    kelakuanIbadah: null,
    kelakuanAkhlaq: null,
    kerajinan: null,
    kedisiplinan: null,
    kerapihan: null,
    kebersihan: null,
    sakit: null,
    ijin: null,
    alpa: null,
    catatanWaliKelas: null,
    kenaikanStatus: null,
    kenaikanTarget: null,
  }
}
