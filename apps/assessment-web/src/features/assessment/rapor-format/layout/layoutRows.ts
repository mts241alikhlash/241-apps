export type RaporGroupCode =
  'SHARIAH' | 'HUMANITIES' | 'NATURAL_SCIENCES' | 'FLAGSHIP_PROGRAM'

export const RAPOR_GROUPS: { code: RaporGroupCode; label: string }[] = [
  { code: 'SHARIAH', label: "A. Al-Ulum Asy-Syar'iyyah" },
  { code: 'HUMANITIES', label: 'B. Al-Ulum Al-Insaniyah' },
  { code: 'NATURAL_SCIENCES', label: 'C. Al-Ulum Al-Kauniyah' },
  { code: 'FLAGSHIP_PROGRAM', label: 'D. Program Unggulan' },
]

export interface LayoutEntry {
  subjectId: string
  groupCode: RaporGroupCode
  parentLabel: string | null
  sortOrder: number
}

export interface LayoutRow {
  subjectId: string
  name: string
  groupCode: RaporGroupCode
  parentLabel: string
  sortOrder: number
}

const GROUP_ORDER = RAPOR_GROUPS.map((group) => group.code)

export function buildLayoutRows(
  subjects: { id: string; name: string }[],
  entries: LayoutEntry[],
): LayoutRow[] {
  const placed = new Map(entries.map((entry) => [entry.subjectId, entry]))
  const rows = subjects.map((subject) => {
    const entry = placed.get(subject.id)
    return {
      subjectId: subject.id,
      name: subject.name,
      groupCode: entry?.groupCode ?? 'FLAGSHIP_PROGRAM',
      parentLabel: entry?.parentLabel ?? '',
      sortOrder: entry?.sortOrder ?? Number.MAX_SAFE_INTEGER,
    }
  })
  return rows
    .sort(
      (a, b) =>
        GROUP_ORDER.indexOf(a.groupCode) - GROUP_ORDER.indexOf(b.groupCode) ||
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name, 'id'),
    )
    .map((row, index) => ({ ...row, sortOrder: index + 1 }))
}

export function moveRow(
  rows: LayoutRow[],
  index: number,
  direction: -1 | 1,
): LayoutRow[] {
  const target = index + direction
  if (target < 0 || target >= rows.length) return rows
  if (rows[target].groupCode !== rows[index].groupCode) return rows
  const next = [...rows]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next.map((row, position) => ({ ...row, sortOrder: position + 1 }))
}

export function groupCodeOf(target: EventTarget | null): RaporGroupCode {
  const value = target instanceof HTMLSelectElement ? target.value : ''
  return GROUP_ORDER.includes(value as RaporGroupCode)
    ? (value as RaporGroupCode)
    : RAPOR_GROUPS[0].code
}

export function setRowGroup(
  rows: LayoutRow[],
  index: number,
  groupCode: RaporGroupCode,
): LayoutRow[] {
  return rows.map((row, position) =>
    position === index ? { ...row, groupCode } : row,
  )
}

export function toLayoutPayload(rows: LayoutRow[]): LayoutEntry[] {
  return rows.map((row) => ({
    subjectId: row.subjectId,
    groupCode: row.groupCode,
    parentLabel: row.parentLabel.trim() === '' ? null : row.parentLabel.trim(),
    sortOrder: row.sortOrder,
  }))
}
