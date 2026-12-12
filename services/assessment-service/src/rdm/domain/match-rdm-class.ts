import type { RdmClassEntry } from './rdm-gateway.js'

export type RdmClassMatch =
  | { match: RdmClassEntry }
  | { error: 'none' | 'ambiguous'; offered: RdmClassEntry[] }

const classKey = (name: string): string =>
  name.replace(/[\s.]/g, '').toLowerCase()
const subjectKey = (name: string): string => name.trim().toLowerCase()

export function matchRdmClass(
  entries: RdmClassEntry[],
  className: string,
  subjectName: string,
): RdmClassMatch {
  const found = entries.filter(
    (entry) =>
      classKey(entry.className) === classKey(className) &&
      subjectKey(entry.subjectName) === subjectKey(subjectName),
  )
  if (found.length === 1) return { match: found[0] }
  return { error: found.length === 0 ? 'none' : 'ambiguous', offered: entries }
}
