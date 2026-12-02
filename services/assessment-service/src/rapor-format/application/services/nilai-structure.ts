import {
  arrangeSubjects,
  type ArrangeableSubject,
  type ArrangedEntry,
  type SubjectPlacement,
} from './arrange-rapor-subjects.js'

const PAI = 'Pendidikan Agama Islam'
const MUATAN_LOKAL = 'Muatan Lokal'
const KEPESANTRENAN = 'Mapel Kepesantrenan'

const NILAI_STRUCTURE: [string, string | null][] = [
  ["al-qur'an hadits", PAI],
  ['akidah akhlak', PAI],
  ['fikih', PAI],
  ['sejarah kebudayaan islam', PAI],
  ['bahasa arab', null],
  ['pendidikan pancasila dan kewarganegaraan', null],
  ['bahasa indonesia', null],
  ['matematika', null],
  ['ilmu pengetahuan alam', null],
  ['ilmu pengetahuan sosial', null],
  ['bahasa inggris', null],
  ['pendidikan jasmani, olahraga, dan kesehatan', null],
  ['informatika', null],
  ['seni dan budaya', null],
  ['prakarya', null],
  ['bahasa sunda', MUATAN_LOKAL],
  ['tahfidz', MUATAN_LOKAL],
]

const normalize = (name: string): string =>
  name.trim().toLowerCase().replace('fiqih', 'fikih')

const UNLISTED_SORT_ORDER = NILAI_STRUCTURE.length

export function arrangeNilaiSubjects<T extends ArrangeableSubject>(
  subjects: T[],
): ArrangedEntry<T>[] {
  const placements = new Map<string, SubjectPlacement>()
  for (const subject of subjects) {
    const position = NILAI_STRUCTURE.findIndex(
      ([name]) => name === normalize(subject.name),
    )
    placements.set(
      subject.subjectId,
      position >= 0
        ? { parentLabel: NILAI_STRUCTURE[position][1], sortOrder: position }
        : { parentLabel: KEPESANTRENAN, sortOrder: UNLISTED_SORT_ORDER },
    )
  }
  return arrangeSubjects(subjects, placements)
}
