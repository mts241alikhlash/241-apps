export interface SubjectPlacement {
  parentLabel: string | null
  sortOrder: number
}

export interface ArrangeableSubject {
  subjectId: string
  name: string
}

export interface ArrangedEntry<T> {
  number: number
  parentLabel: string | null
  letter: string | null
  subject: T
}

const UNPLACED_SORT_ORDER = Number.MAX_SAFE_INTEGER

export function arrangeSubjects<T extends ArrangeableSubject>(
  subjects: T[],
  placements: Map<string, SubjectPlacement>,
): ArrangedEntry<T>[] {
  const sorted = subjects
    .map((subject) => ({
      parentLabel: placements.get(subject.subjectId)?.parentLabel ?? null,
      sortOrder:
        placements.get(subject.subjectId)?.sortOrder ?? UNPLACED_SORT_ORDER,
      subject,
    }))
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.subject.name.localeCompare(b.subject.name, 'id'),
    )

  const blocks = new Map<string, typeof sorted>()
  for (const item of sorted) {
    const key = item.parentLabel ?? `subject:${item.subject.subjectId}`
    blocks.set(key, [...(blocks.get(key) ?? []), item])
  }

  return [...blocks.values()].flatMap((block, position) =>
    block.map((item, index) => ({
      number: position + 1,
      parentLabel: item.parentLabel,
      letter:
        item.parentLabel === null ? null : String.fromCharCode(97 + index),
      subject: item.subject,
    })),
  )
}
