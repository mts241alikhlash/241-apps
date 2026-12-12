import type { RdmClassEntry } from './rdm-gateway.js'

export type RdmClassMatch =
  | { match: RdmClassEntry }
  | { error: 'none' | 'ambiguous'; offered: RdmClassEntry[] }

const classKey = (name: string): string =>
  name.replace(/[\s.-]/g, '').toLowerCase()
const subjectKey = (name: string): string => name.trim().toLowerCase()

export function matchRdmClass(
  entries: RdmClassEntry[],
  className: string,
  subjectName: string,
): RdmClassMatch {
  const inClass = entries.filter(
    (entry) => classKey(entry.className) === classKey(className),
  )
  const found = inClass.filter(
    (entry) => subjectKey(entry.subjectName) === subjectKey(subjectName),
  )
  if (found.length === 1) return { match: found[0] }
  if (found.length === 0 && inClass.length === 1) return { match: inClass[0] }
  return {
    error: found.length > 1 || inClass.length > 1 ? 'ambiguous' : 'none',
    offered: entries,
  }
}
