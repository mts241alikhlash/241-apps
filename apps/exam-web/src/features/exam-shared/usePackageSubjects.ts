import { onMounted, ref } from 'vue'
import { examScheduleService } from '@/features/exam-schedule/services/examScheduleService'
import { subjectApi } from '@/features/lookup/subject'

interface SubjectNames {
  byPackage: Map<string, string>
  bySubject: Map<string, string>
}

const EMPTY: SubjectNames = {
  byPackage: new Map<string, string>(),
  bySubject: new Map<string, string>(),
}

let loaded: SubjectNames | null = null
let inflight: Promise<SubjectNames> | null = null

async function fetchMap(): Promise<SubjectNames> {
  const [packages, subjects] = await Promise.all([
    examScheduleService.loadPackages(),
    subjectApi.getSubjects({ page: 1, limit: 200 }),
  ])
  const names = new Map(subjects.data.map((item) => [item.id, item.name]))
  const byPackage = new Map(
    packages.flatMap((item) => {
      const name = names.get(item.subjectId)
      return name === undefined ? [] : [[item.id, name] as const]
    }),
  )
  return { byPackage, bySubject: names }
}

async function loadMap(): Promise<SubjectNames> {
  if (loaded !== null) return loaded
  inflight ??= fetchMap()
    .then((map) => {
      loaded = map
      return map
    })
    .catch(() => EMPTY)
    .finally(() => {
      inflight = null
    })
  return inflight
}

export const subjectFromTitle = (title: string): string => {
  const subject = title
    .replace(
      /^(Paket\s+)?(ASAS|ASTS|UAS|UTS|PAS|PTS|UH|Ulangan Harian|Tugas)\s+/i,
      '',
    )
    .replace(/\s+Kelas\s+\d+.*$/i, '')
    .trim()
  return subject === '' ? title : subject
}

export function usePackageSubjects() {
  const names = ref(loaded ?? EMPTY)
  const ready = ref(loaded !== null)

  onMounted(async () => {
    names.value = await loadMap()
    ready.value = true
  })

  const subjectOf = (
    packageId: string | null,
    title: string | null,
    subjectId: string | null = null,
  ): string =>
    (packageId === null ? undefined : names.value.byPackage.get(packageId)) ??
    (subjectId === null ? undefined : names.value.bySubject.get(subjectId)) ??
    subjectFromTitle(title ?? '-')

  return { subjectOf, ready }
}
