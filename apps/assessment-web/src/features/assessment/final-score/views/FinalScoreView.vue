<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Loader2, Pencil } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Input } from '@mts241alikhlash/ui/input'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import FinalScoreDetailDialog from '../components/FinalScoreDetailDialog.vue'
import { useHomeroomClassroom } from '../../homeroom/composables/useHomeroomClassroom'
import {
  finalScoreApi,
  type FinalScoreStudent,
  type FinalScoreSubject,
} from '../api/finalScoreApi'

interface ClassSubject {
  subjectId: string
  subjectName: string
  gradeId: string
  gradeName: string
  gradeLevel: number
  classroomId: string
  classroomCode: string
  passingScore: number
  canEditManual: boolean
  students: FinalScoreStudent[]
}

interface DrillRow {
  key: string
  name: string
  gradeCount: number
  classroomCount: number
  studentCount: number
  average: number | null
  passingScore: number | null
  incomplete: number
}

type StudentRow = FinalScoreStudent & { no: number }
type Level = 'subject' | 'grade' | 'classroom' | 'student'

const BASE = '/report-card/final-scores'
const route = useRoute()
const router = useRouter()

const { semesters, classroomOptions, selectedSemesterId, loadSemesters } =
  useHomeroomClassroom(finalScoreApi.getClassrooms)

const records = ref<ClassSubject[]>([])
const loading = ref(false)
const filterOpen = ref(false)
const search = ref('')
const detailOpen = ref(false)
const detailStudent = ref<FinalScoreStudent | null>(null)

function openStudent(row: FinalScoreStudent) {
  detailStudent.value = row
  detailOpen.value = true
}

const queryValue = (name: string) => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}
const subjectId = computed(() => queryValue('subject'))
const gradeId = computed(() => (subjectId.value ? queryValue('grade') : null))
const classroomId = computed(() =>
  gradeId.value ? queryValue('classroom') : null,
)

const level = computed<Level>(() => {
  if (classroomId.value) return 'student'
  if (gradeId.value) return 'classroom'
  if (subjectId.value) return 'grade'
  return 'subject'
})

const inSubject = computed(() =>
  records.value.filter((r) => r.subjectId === subjectId.value),
)
const inGrade = computed(() =>
  inSubject.value.filter((r) => r.gradeId === gradeId.value),
)
const current = computed(
  () => inGrade.value.find((r) => r.classroomId === classroomId.value) ?? null,
)

const subjectName = computed(
  () => inSubject.value[0]?.subjectName ?? 'Mata Pelajaran',
)
const gradeName = computed(() => inGrade.value[0]?.gradeName ?? '-')
const classroomCode = computed(() => current.value?.classroomCode ?? '-')

const editing = ref(false)
const saving = ref(false)
const draft = ref<Record<string, string>>({})

function startEditing() {
  draft.value = Object.fromEntries(
    (current.value?.students ?? []).map((s) => [
      s.enrollmentId,
      s.manualScore === null || s.manualScore === undefined
        ? ''
        : String(s.manualScore),
    ]),
  )
  editing.value = true
}

async function saveManual() {
  const target = current.value
  if (!target) return
  saving.value = true
  try {
    await finalScoreApi.saveManual(
      target.classroomId,
      target.subjectId,
      target.students.map((s) => {
        const value = (draft.value[s.enrollmentId] ?? '').trim()
        return {
          enrollmentId: s.enrollmentId,
          score: value === '' ? null : Math.min(100, Number(value)),
        }
      }),
      selectedSemesterId.value || undefined,
    )
    editing.value = false
    toast.success('Nilai manual disimpan.')
    await load()
  } finally {
    saving.value = false
  }
}

const number = (value: number | null) =>
  value === null
    ? '-'
    : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

function summarize(key: string, name: string, list: ClassSubject[]): DrillRow {
  const students = list.flatMap((r) => r.students)
  const scored = students.filter((s) => s.score !== null)
  const passing = new Set(list.map((r) => r.passingScore))
  return {
    key,
    name,
    gradeCount: new Set(list.map((r) => r.gradeId)).size,
    classroomCount: new Set(list.map((r) => r.classroomId)).size,
    studentCount: students.length,
    average:
      scored.length === 0
        ? null
        : scored.reduce((sum, s) => sum + (s.score ?? 0), 0) / scored.length,
    passingScore: passing.size === 1 ? [...passing][0] : null,
    incomplete: students.filter((s) => s.isComplete === false).length,
  }
}

function groupBy(
  list: ClassSubject[],
  keyOf: (r: ClassSubject) => string,
  nameOf: (r: ClassSubject) => string,
  orderOf: (r: ClassSubject) => number | string,
): DrillRow[] {
  const groups = new Map<string, ClassSubject[]>()
  for (const record of list) {
    const bucket = groups.get(keyOf(record)) ?? []
    bucket.push(record)
    groups.set(keyOf(record), bucket)
  }
  return [...groups.entries()]
    .sort(([, a], [, b]) =>
      String(orderOf(a[0])).localeCompare(String(orderOf(b[0])), 'id', {
        numeric: true,
      }),
    )
    .map(([key, bucket]) => summarize(key, nameOf(bucket[0]), bucket))
}

const keyword = computed(() => search.value.trim().toLocaleLowerCase('id'))
const matches = (text: string | null) =>
  !keyword.value || (text ?? '').toLocaleLowerCase('id').includes(keyword.value)

const drillRows = computed<DrillRow[]>(() =>
  level.value === 'subject'
    ? groupBy(
        records.value,
        (r) => r.subjectId,
        (r) => r.subjectName,
        (r) => r.subjectName,
      ).filter((row) => matches(row.name))
    : level.value === 'grade'
      ? groupBy(
          inSubject.value,
          (r) => r.gradeId,
          (r) => r.gradeName,
          (r) => String(r.gradeLevel).padStart(3, '0'),
        )
      : groupBy(
          inGrade.value,
          (r) => r.classroomId,
          (r) => r.classroomCode,
          (r) => r.classroomCode,
        ),
)

const studentRows = computed<StudentRow[]>(() =>
  (current.value?.students ?? [])
    .map((student, index) => ({ ...student, no: index + 1 }))
    .filter((row) => matches(row.studentName) || matches(row.studentNis)),
)

const LEVEL_LABEL: Record<Exclude<Level, 'student'>, string> = {
  subject: 'Mata Pelajaran',
  grade: 'Tingkat',
  classroom: 'Kelas',
}

const pageTitle = computed(() => {
  if (level.value === 'student') return `Kelas ${classroomCode.value}`
  if (level.value === 'classroom') return `Tingkat ${gradeName.value}`
  if (level.value === 'grade') return subjectName.value
  return 'Nilai Akhir'
})

const backLabel = computed(() => {
  if (level.value === 'student') return 'Kembali ke daftar kelas'
  if (level.value === 'classroom') return 'Kembali ke daftar tingkat'
  return 'Kembali ke daftar mapel'
})

const itemLabel = computed(
  () =>
    ({
      subject: 'subject',
      grade: 'grade',
      classroom: 'classroom',
      student: 'student',
    })[level.value],
)

function drill(query: Record<string, string>) {
  void router.push({ path: BASE, query })
}

function open(row: DrillRow) {
  if (level.value === 'subject') drill({ subject: row.key })
  else if (level.value === 'grade')
    drill({ subject: subjectId.value ?? '', grade: row.key })
  else
    drill({
      subject: subjectId.value ?? '',
      grade: gradeId.value ?? '',
      classroom: row.key,
    })
}

function goBack() {
  if (level.value === 'student')
    drill({ subject: subjectId.value ?? '', grade: gradeId.value ?? '' })
  else if (level.value === 'classroom')
    drill({ subject: subjectId.value ?? '' })
  else drill({})
}

const countColumn = (
  id: 'gradeCount' | 'classroomCount' | 'studentCount',
  header: string,
  unit: string,
): ColumnDef<DrillRow> => ({
  id,
  header,
  meta: {
    align: 'center',
    mobileLabel: header,
    mobileValue: (row: DrillRow) => `${row[id]} ${unit}`,
  },
  cell: ({ row }) => `${row.original[id]} ${unit}`,
})

const drillColumns = computed<ColumnDef<DrillRow>[]>(() => [
  {
    id: 'name',
    header: LEVEL_LABEL[level.value as Exclude<Level, 'student'>],
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  ...(level.value === 'subject'
    ? [countColumn('gradeCount', 'Jumlah Tingkat', 'tingkat')]
    : []),
  ...(level.value !== 'classroom'
    ? [countColumn('classroomCount', 'Jumlah Kelas', 'kelas')]
    : []),
  countColumn('studentCount', 'Jumlah Siswa', 'siswa'),
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: DrillRow) => number(row.average),
    },
    cell: ({ row }) => number(row.original.average),
  },
  {
    id: 'kktp',
    header: 'KKTP',
    meta: {
      align: 'center',
      mobileLabel: 'KKTP',
      mobileValue: (row: DrillRow) => row.passingScore ?? '-',
    },
    cell: ({ row }) => row.original.passingScore ?? '-',
  },
  {
    id: 'incomplete',
    header: 'Belum Tuntas',
    meta: {
      align: 'center',
      mobileLabel: 'Belum Tuntas',
      mobileValue: (row: DrillRow) => row.incomplete,
    },
    cell: ({ row }) =>
      row.original.incomplete > 0
        ? h(Badge, { variant: 'destructive' }, () => row.original.incomplete)
        : '0',
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Buka',
        hideEdit: true,
        hideDelete: true,
        onView: () => open(row.original),
      }),
  },
])

const center = (
  id: string,
  header: string,
  read: (row: StudentRow) => string,
): ColumnDef<StudentRow> => ({
  id,
  header,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const studentColumns = computed<ColumnDef<StudentRow>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 48,
    meta: { align: 'center', mobile: 'hide' },
    cell: ({ row }) => row.original.no,
  },
  {
    id: 'name',
    header: 'Nama',
    size: 220,
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  center('nis', 'NIS', (row) => row.studentNis ?? '-'),
  center('nisn', 'NISN', (row) => row.studentNisn ?? '-'),
  center('daily', 'Harian', (row) => number(row.daily)),
  center('assignment', 'Tugas', (row) => number(row.assignment)),
  center('midterm', 'ASTS', (row) => number(row.midterm)),
  center('final', 'ASAS', (row) => number(row.final)),
  {
    id: 'score',
    header: 'Nilai Akhir',
    size: 128,
    meta: {
      align: 'center',
      mobileLabel: 'Nilai Akhir',
      mobileValue: (row: StudentRow) => number(row.score),
    },
    cell: ({ row }) => {
      const student = row.original
      if (editing.value)
        return h(Input, {
          modelValue: draft.value[student.enrollmentId] ?? '',
          inputmode: 'numeric',
          maxlength: 5,
          class: 'mx-auto w-20 text-center',
          placeholder: number(student.calculatedScore ?? student.score),
          'aria-label': `Nilai manual ${student.studentName ?? ''}`,
          'data-row-click-ignore': '',
          'onUpdate:modelValue': (v: string | number) => {
            draft.value[student.enrollmentId] = String(v).replace(
              /[^0-9.]/g,
              '',
            )
          },
        })
      if (student.manualScore === null || student.manualScore === undefined)
        return number(student.score)
      return h('span', { class: 'inline-flex items-center gap-1' }, [
        number(student.score),
        h(Badge, { variant: 'secondary' }, () => 'Manual'),
      ])
    },
  },
  center('predicate', 'Predikat', (row) => row.predicate ?? '-'),
  {
    id: 'complete',
    header: 'Ketuntasan',
    size: 104,
    meta: {
      align: 'center',
      mobileLabel: 'Ketuntasan',
      mobileValue: (row: StudentRow) =>
        row.isComplete === null ? '-' : row.isComplete ? 'Tuntas' : 'Belum',
    },
    cell: ({ row }) =>
      row.original.isComplete === null
        ? '-'
        : h(
            Badge,
            { variant: row.original.isComplete ? 'success' : 'destructive' },
            () => (row.original.isComplete ? 'Tuntas' : 'Belum'),
          ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    size: 56,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Rincian',
        hideEdit: true,
        hideDelete: true,
        onView: () => openStudent(row.original),
      }),
  },
])

const emptyMessage = computed(() => {
  if (keyword.value) return `Tidak ada ${itemLabel.value} yang cocok.`
  if (classroomOptions.value.length === 0)
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  return 'Belum ada nilai di semester ini.'
})

useBreadcrumbs(() => [
  { title: 'Rapor', href: '#' },
  { title: 'Nilai Akhir', href: BASE },
  ...(subjectId.value
    ? [{ title: subjectName.value, href: `${BASE}?subject=${subjectId.value}` }]
    : []),
  ...(gradeId.value
    ? [
        {
          title: `Tingkat ${gradeName.value}`,
          href: `${BASE}?subject=${subjectId.value}&grade=${gradeId.value}`,
        },
      ]
    : []),
  ...(classroomId.value
    ? [{ title: `Kelas ${classroomCode.value}`, href: '#' }]
    : []),
])

function toRecords(
  classroom: (typeof classroomOptions.value)[number],
  subjects: FinalScoreSubject[],
): ClassSubject[] {
  return subjects.map((subject) => ({
    subjectId: subject.subjectId,
    subjectName: subject.name,
    gradeId: classroom.gradeId ?? '-',
    gradeName: gradeText(classroom.gradeName),
    gradeLevel: classroom.gradeLevel ?? 0,
    classroomId: classroom.id,
    classroomCode: classroom.code,
    passingScore: subject.passingScore,
    canEditManual: subject.canEditManual ?? false,
    students: subject.students,
  }))
}

async function load() {
  const classrooms = classroomOptions.value
  if (classrooms.length === 0) {
    records.value = []
    return
  }
  loading.value = true
  try {
    const results = await Promise.all(
      classrooms.map(async (classroom) =>
        toRecords(
          classroom,
          (
            await finalScoreApi.getClassroom(
              classroom.id,
              selectedSemesterId.value || undefined,
            )
          ).data.data.subjects,
        ),
      ),
    )
    records.value = results.flat()
  } catch {
    records.value = []
  } finally {
    loading.value = false
  }
}

watch(classroomOptions, () => void load())
watch([level, classroomId], () => {
  search.value = ''
  editing.value = false
})

onMounted(() => void loadSemesters())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            v-if="level !== 'subject'"
            :label="backLabel"
            @click="goBack"
          />
          <CardTitle size="lg">{{ pageTitle }}</CardTitle>
        </div>
        <Button
          v-if="level === 'student' && current?.canEditManual && !editing"
          class="shrink-0"
          @click="startEditing"
        >
          <Pencil />
          Ubah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          v-if="level === 'student'"
          mobile="cards"
          :columns="studentColumns"
          :data="studentRows"
          :is-loading="loading"
          :pinned-columns="{
            left: ['no', 'name'],
            right: ['complete', 'actions'],
          }"
          item-label="siswa"
          hide-pagination
          :row-clickable="() => true"
          @row-click="(row: StudentRow) => !editing && openStudent(row)"
        >
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari siswa"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              label="Cari siswa"
              class="w-full"
            />
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>

        <DataTable
          v-else
          mobile="cards"
          :columns="drillColumns"
          :data="drillRows"
          :is-loading="loading"
          :item-label="itemLabel"
          :row-clickable="() => true"
          hide-pagination
          @row-click="open"
        >
          <template
            v-if="level === 'subject'"
            #filters
          >
            <AcademicPeriodFilter
              v-model:semester-id="selectedSemesterId"
              :semesters="semesters"
            />
          </template>
          <template
            v-if="level === 'subject'"
            #header-right
          >
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari mapel"
            />
          </template>
          <template
            v-if="level === 'subject'"
            #mobile-toolbar
          >
            <SearchInput
              v-model="search"
              label="Cari mapel"
              class="w-full"
            />
          </template>
          <template
            v-if="level === 'subject'"
            #mobile-filter
          >
            <Button
              variant="outline"
              class="shrink-0"
              @click="filterOpen = true"
            >
              <Filter />
              Filter
            </Button>
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter
        v-if="editing"
        class="justify-end gap-2"
      >
        <Button
          variant="outline"
          :disabled="saving"
          @click="editing = false"
        >
          Batal
        </Button>
        <Button
          :disabled="saving"
          @click="saveManual"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          Simpan
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>

    <FinalScoreDetailDialog
      v-model:open="detailOpen"
      :student="detailStudent"
      :subject-name="subjectName"
      :passing-score="current?.passingScore ?? null"
    />

    <Dialog v-model:open="filterOpen">
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>Filter Nilai Akhir</DialogTitle>
          <DialogDescription
            >Pilih tahun ajaran dan semester.</DialogDescription
          >
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="selectedSemesterId"
            :semesters="semesters"
            full-width
          />
        </DialogBody>
        <DialogFooter standard>
          <Button @click="filterOpen = false">Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
