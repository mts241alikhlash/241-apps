<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { FileOutput, FileSpreadsheet } from '@lucide/vue'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { AcademicPeriodFilter, semesterApi } from '@/features/lookup/semester'
import type { Semester } from '@/features/lookup/semester'
import { studentApi } from '@/features/lookup/student'
import { loadAssignments } from '@/features/lookup/teaching-assignment'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment'
import RdmFillDialog from '../components/RdmFillDialog.vue'
import ScoreExchangeDialog from '../components/ScoreExchangeDialog.vue'
import type { RdmWorkbookKind } from '../types'

interface Row {
  key: string
  name: string
  gradeCount: number
  classroomCount: number
  studentCount: number | null
  passingScore: number | null
  assignmentId: string | null
}

type Level = 'subject' | 'grade' | 'classroom'

const route = useRoute()
const router = useRouter()

const kind = computed<RdmWorkbookKind>(() =>
  route.meta.exportKind === 'sas' ? 'sas' : 'sumatif',
)
const base = computed(() => route.path)
const pageName = computed(() =>
  kind.value === 'sas' ? 'Ekspor Nilai' : 'Impor/Ekspor Nilai',
)
const parentTitle = computed(() =>
  kind.value === 'sas' ? 'Ujian' : 'Penilaian Harian',
)

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const assignments = ref<TeachingAssignment[]>([])
const loading = ref(false)
const search = ref('')
const fillOpen = ref(false)
const activeAssignmentId = ref<string | null>(null)

const queryValue = (name: string) => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}
const subjectId = computed(() => queryValue('subject'))
const gradeId = computed(() => (subjectId.value ? queryValue('grade') : null))

const level = computed<Level>(() => {
  if (gradeId.value) return 'classroom'
  if (subjectId.value) return 'grade'
  return 'subject'
})

const studentCounts = ref(new Map<string, number>())

function sumStudents(classroomIds: Set<string>): number | null {
  let total = 0
  for (const id of classroomIds) {
    const count = studentCounts.value.get(id)
    if (count === undefined) return null
    total += count
  }
  return total
}

async function loadStudentCounts() {
  const ids = [...new Set(assignments.value.map((a) => a.classroomId))]
  const pages = await Promise.all(
    ids.map((classroomId) =>
      studentApi
        .getStudents({ classroomId, semesterId: semesterId.value, limit: 1 })
        .catch(() => null),
    ),
  )
  const counts = new Map<string, number>()
  pages.forEach((page, index) => {
    const total = page?.data?.meta?.total
    const id = ids[index]
    if (id && total !== undefined) counts.set(id, total)
  })
  studentCounts.value = counts
}

const records = computed(() =>
  assignments.value.map((assignment) => ({
    assignment,
    subjectName: assignment.subject?.name ?? '-',
    gradeId: assignment.classroom?.gradeId ?? '-',
    gradeName: gradeText(assignment.classroom?.grade?.name),
    gradeLevel: assignment.classroom?.grade?.level ?? 0,
    classroomName:
      assignment.classroom?.code ?? assignment.classroom?.name ?? '-',
  })),
)

const inSubject = computed(() =>
  records.value.filter((r) => r.assignment.subjectId === subjectId.value),
)
const inGrade = computed(() =>
  inSubject.value.filter((r) => r.gradeId === gradeId.value),
)

const subjectName = computed(() => inSubject.value[0]?.subjectName ?? 'Mapel')
const gradeName = computed(() => inGrade.value[0]?.gradeName ?? '-')

const keyword = computed(() => search.value.trim().toLocaleLowerCase('id'))

const rows = computed<Row[]>(() => {
  if (level.value === 'classroom') {
    return inGrade.value
      .map((r) => ({
        key: r.assignment.classroomId,
        name: r.classroomName,
        gradeCount: 1,
        classroomCount: 1,
        studentCount: studentCounts.value.get(r.assignment.classroomId) ?? null,
        passingScore: r.assignment.passingScore ?? null,
        assignmentId: r.assignment.id,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
  }
  const source = level.value === 'grade' ? inSubject.value : records.value
  const groups = new Map<
    string,
    {
      name: string
      order: string
      ids: Set<string>
      grades: Set<string>
    }
  >()
  for (const r of source) {
    const key = level.value === 'grade' ? r.gradeId : r.assignment.subjectId
    const name = level.value === 'grade' ? r.gradeName : r.subjectName
    const order =
      level.value === 'grade' ? String(r.gradeLevel).padStart(3, '0') : name
    const group = groups.get(key) ?? {
      name,
      order,
      ids: new Set<string>(),
      grades: new Set<string>(),
    }
    group.ids.add(r.assignment.classroomId)
    group.grades.add(r.gradeId)
    groups.set(key, group)
  }
  return [...groups.entries()]
    .sort(([, a], [, b]) =>
      a.order.localeCompare(b.order, 'id', { numeric: true }),
    )
    .map(([key, g]) => ({
      key,
      name: g.name,
      gradeCount: g.grades.size,
      classroomCount: g.ids.size,
      studentCount: sumStudents(g.ids),
      passingScore: null,
      assignmentId: null,
    }))
    .filter(
      (row) =>
        level.value !== 'subject' ||
        !keyword.value ||
        row.name.toLocaleLowerCase('id').includes(keyword.value),
    )
})

function drill(query: Record<string, string>) {
  void router.push({ path: base.value, query })
}

function open(row: Row) {
  if (level.value === 'classroom') {
    if (kind.value === 'sumatif') openExchange(row)
    else openFill(row)
  } else if (level.value === 'subject') drill({ subject: row.key })
  else if (level.value === 'grade')
    drill({ subject: subjectId.value ?? '', grade: row.key })
}

function goBack() {
  if (level.value === 'classroom') drill({ subject: subjectId.value ?? '' })
  else drill({})
}

const activeTitle = ref('')

const exchangeOpen = ref(false)

function select(row: Row) {
  activeAssignmentId.value = row.assignmentId
  activeTitle.value = `${subjectName.value} · ${row.name}`
}

function openExchange(row: Row) {
  select(row)
  exchangeOpen.value = true
}

function openFill(row: Row) {
  select(row)
  fillOpen.value = true
}

const countColumn = (
  id: 'gradeCount' | 'classroomCount',
  header: string,
  unit: string,
): ColumnDef<Row> => ({
  id,
  header,
  meta: {
    align: 'center',
    mobileLabel: header,
    mobileValue: (row: Row) => `${row[id]} ${unit}`,
  },
  cell: ({ row }) => `${row.original[id]} ${unit}`,
})

const columns = computed<ColumnDef<Row>[]>(() => [
  {
    id: 'name',
    header: { subject: 'Mata Pelajaran', grade: 'Tingkat', classroom: 'Kelas' }[
      level.value
    ],
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  ...(level.value === 'subject'
    ? [countColumn('gradeCount', 'Jumlah Tingkat', 'tingkat')]
    : []),
  ...(level.value !== 'classroom'
    ? [countColumn('classroomCount', 'Jumlah Kelas', 'kelas')]
    : []),
  {
    id: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: Row) =>
        row.studentCount === null ? '-' : `${row.studentCount} siswa`,
    },
    cell: ({ row }) =>
      row.original.studentCount === null
        ? '-'
        : `${row.original.studentCount} siswa`,
  },
  ...(level.value === 'classroom'
    ? [
        {
          id: 'passingScore',
          header: 'KKTP',
          meta: {
            align: 'center' as const,
            mobileLabel: 'KKTP',
            mobileValue: (row: Row) => row.passingScore ?? '-',
          },
          cell: ({ row }: { row: { original: Row } }) =>
            row.original.passingScore ?? '-',
        },
      ]
    : []),
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      level.value === 'classroom'
        ? h(ActionCell, {
            hideEdit: true,
            hideDelete: true,
            items: [
              ...(kind.value === 'sumatif'
                ? [
                    {
                      label: 'Impor/Ekspor Nilai',
                      icon: FileSpreadsheet,
                      onClick: () => openExchange(row.original),
                    },
                  ]
                : []),
              {
                label: 'Isi Template RDM',
                icon: FileOutput,
                onClick: () => openFill(row.original),
              },
            ],
          })
        : h(ActionCell, {
            viewLabel: 'Buka',
            hideEdit: true,
            hideDelete: true,
            onView: () => open(row.original),
          }),
  },
])

const pageTitle = computed(() => {
  if (level.value === 'classroom') return `Tingkat ${gradeName.value}`
  if (level.value === 'grade') return subjectName.value
  return pageName.value
})

useBreadcrumbs(() => [
  { title: parentTitle.value, href: '#' },
  { title: pageName.value, href: base.value },
  ...(subjectId.value
    ? [
        {
          title: subjectName.value,
          href: `${base.value}?subject=${subjectId.value}`,
        },
      ]
    : []),
  ...(gradeId.value
    ? [{ title: `Tingkat ${gradeName.value}`, href: '#' }]
    : []),
])

async function loadAssignmentsForSemester() {
  if (!semesterId.value) {
    assignments.value = []
    return
  }
  loading.value = true
  try {
    const { rows: loaded } = await loadAssignments({
      semesterId: semesterId.value,
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    assignments.value = loaded
    void loadStudentCounts()
  } finally {
    loading.value = false
  }
}

watch(semesterId, () => void loadAssignmentsForSemester())
watch(level, () => {
  search.value = ''
})

onMounted(async () => {
  const res = await semesterApi.getSemesters({
    limit: PAGINATION.REFERENCE_LIMIT,
  })
  semesters.value = res.data?.data ?? []
  const active = semesters.value.find((s) => s.isActive) ?? semesters.value[0]
  if (active) semesterId.value = active.id
})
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
            :label="
              level === 'classroom'
                ? 'Kembali ke daftar tingkat'
                : 'Kembali ke daftar mapel'
            "
            @click="goBack"
          />
          <CardTitle size="lg">{{ pageTitle }}</CardTitle>
        </div>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="rows"
          :is-loading="loading"
          :item-label="
            { subject: 'subject', grade: 'grade', classroom: 'classroom' }[
              level
            ]
          "
          :row-clickable="() => true"
          hide-pagination
          @row-click="open"
        >
          <template
            v-if="level === 'subject'"
            #filters
          >
            <AcademicPeriodFilter
              v-model:semester-id="semesterId"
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
          <template #empty>
            <DataTableEmpty
              message="Belum ada jadwal mengajar di semester ini."
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>
    <ScoreExchangeDialog
      v-if="activeAssignmentId && kind === 'sumatif'"
      v-model:open="exchangeOpen"
      :teaching-assignment-id="activeAssignmentId"
      :title="activeTitle"
    />
    <RdmFillDialog
      v-if="activeAssignmentId"
      v-model:open="fillOpen"
      :teaching-assignment-id="activeAssignmentId"
      :kind="kind"
      :title="activeTitle"
    />
  </div>
</template>
