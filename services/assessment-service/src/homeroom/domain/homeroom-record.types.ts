export const PREDICATE_LETTERS = ['A', 'B', 'C', 'D'] as const
export type PredicateLetter = (typeof PREDICATE_LETTERS)[number]

export const PROMOTION_STATUSES = ['PROMOTED', 'RETAINED'] as const
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number]

export const PERSONALITY_FIELDS = [
  'worshipConduct',
  'moralConduct',
  'diligence',
  'discipline',
  'neatness',
  'cleanliness',
] as const
export type PersonalityField = (typeof PERSONALITY_FIELDS)[number]

export interface Extracurricular {
  name: string
  score: number | null
  grade: PredicateLetter | null
  description?: string | null
}

export type Personality = Record<PersonalityField, PredicateLetter | null>

export interface HomeroomRecordValues extends Personality {
  extracurriculars: Extracurricular[]
  sickDays: number | null
  excusedDays: number | null
  absentDays: number | null
  homeroomNote: string | null
  cocurricularNote?: string | null
  parentNote?: string | null
  promotionStatus: PromotionStatus | null
  promotionTarget: string | null
}

export interface HomeroomRecordEntity extends HomeroomRecordValues {
  enrollmentId: string
}

export interface AbsenceTotals {
  sickDays: number
  excusedDays: number
  absentDays: number
}

export function emptyHomeroomRecordValues(): HomeroomRecordValues {
  return {
    extracurriculars: [],
    worshipConduct: null,
    moralConduct: null,
    diligence: null,
    discipline: null,
    neatness: null,
    cleanliness: null,
    sickDays: null,
    excusedDays: null,
    absentDays: null,
    homeroomNote: null,
    cocurricularNote: null,
    parentNote: null,
    promotionStatus: null,
    promotionTarget: null,
  }
}
