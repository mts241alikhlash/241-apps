import {
  RAPOR_GROUP_CODES,
  type RaporGroupCode,
} from '../../domain/rapor-format.types.js'
import { RAPOR_GROUP_HEADINGS } from '../../constants/rapor-format.constants.js'

export interface SubjectPlacement {
  groupCode: RaporGroupCode
  parentLabel: string | null
  sortOrder: number
}

export interface ArrangeableSubject {
  subjectId: string
  name: string
}

export interface ArrangedEntry<T> {
  parentLabel: string | null
  letter: string | null
  subject: T
}

export interface ArrangedGroup<T> {
  code: RaporGroupCode
  heading: string
  entries: ArrangedEntry<T>[]
}

const UNPLACED_SORT_ORDER = Number.MAX_SAFE_INTEGER

export function arrangeSubjects<T extends ArrangeableSubject>(
  subjects: T[],
  placements: Map<string, SubjectPlacement>,
): ArrangedGroup<T>[] {
  const byGroup = new Map<
    RaporGroupCode,
    (SubjectPlacement & { subject: T })[]
  >()
  for (const subject of subjects) {
    const placement = placements.get(subject.subjectId) ?? {
      groupCode: 'FLAGSHIP_PROGRAM' as const,
      parentLabel: null,
      sortOrder: UNPLACED_SORT_ORDER,
    }
    const bucket = byGroup.get(placement.groupCode) ?? []
    bucket.push({ ...placement, subject })
    byGroup.set(placement.groupCode, bucket)
  }

  return RAPOR_GROUP_CODES.flatMap((code) => {
    const bucket = byGroup.get(code)
    if (!bucket || bucket.length === 0) return []
    return [
      {
        code,
        heading: RAPOR_GROUP_HEADINGS[code],
        entries: groupEntries(bucket),
      },
    ]
  })
}

function groupEntries<T extends ArrangeableSubject>(
  items: (SubjectPlacement & { subject: T })[],
): ArrangedEntry<T>[] {
  const sorted = [...items].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.subject.name.localeCompare(b.subject.name, 'id'),
  )

  const parents = new Map<string | null, (typeof sorted)[number][]>()
  for (const item of sorted) {
    const key = item.parentLabel
    const bucket = parents.get(key) ?? []
    bucket.push(item)
    parents.set(key, bucket)
  }

  return [...parents].flatMap(([parentLabel, children]) =>
    children.map((child, index) => ({
      parentLabel,
      letter: parentLabel === null ? null : String.fromCharCode(97 + index),
      subject: child.subject,
    })),
  )
}
