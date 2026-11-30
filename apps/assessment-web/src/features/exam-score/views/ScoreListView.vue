<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { AcademicPeriodFilter, semesterApi } from '@/features/lookup/semester'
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
import {
  classroomApi,
  gradeIdOf,
  gradeLabelOf,
} from '@/features/lookup/classroom'
import type { Classroom } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'
import { studentApi } from '@/features/lookup/student'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { buildScoreColumns } from '../components/scoreColumns'
import { useScoreList } from '../composables/useScoreList'
import type { ExamScore } from '../types'

interface SubjectRow {
  id: string
  name: string
  gradeCount: number
  examCount: number
  classroomCount: number
  studentCount: number
  average: number
}

interface ExamRow {
  title: string
  gradeCount: number
  classroomCount: number
  studentCount: number
  average: number
}

interface GradeRow {
  id: string
  name: string
  classroomCount: number
  studentCount: number
  average: number
}

interface ClassroomRow {
  id: string
  name: string
  studentCount: number
  average: number
}

type DrillRow = SubjectRow | ExamRow | GradeRow | ClassroomRow | ExamScore

const route = useRoute()
const router = useRouter()

const page = ref(1)
const pageSize = ref(10)
const semesterId = ref('')
const filterOpen = ref(false)
const search = ref('')
const classrooms = ref<Classroom[]>([])
const subjects = ref<{ id: string; name: string }[]>([])

const { scores, loading, listError, refresh } = useScoreList({ semesterId })

const queryValue = (name: string): string | null => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}

const activeSubjectId = computed(() => queryValue('mapel'))
const activeExamTitle = computed(() =>
  activeSubjectId.value ? queryValue('ujian') : null,
)
const activeGradeId = computed(() =>
  activeExamTitle.value ? queryValue('tingkat') : null,
)
const activeClassroomId = computed(() =>
  activeGradeId.value ? queryValue('kelas') : null,
)

const level = computed<'subject' | 'exam' | 'grade' | 'classroom' | 'student'>(
  () => {
    if (activeClassroomId.value) return 'student'
    if (activeGradeId.value) return 'classroom'
    if (activeExamTitle.value) return 'grade'
    if (activeSubjectId.value) return 'exam'
    return 'subject'
  },
)

const subjectById = computed(
  () => new Map(subjects.value.map((s) => [s.id, s.name])),
)

const classroomById = computed(
  () => new Map(classrooms.value.map((c) => [c.id, c])),
)

const gradeLabelById = computed(() => {
  const map = new Map<string, string>()
  for (const classroom of classrooms.value) {
    const id = gradeIdOf(classroom)
    if (id && !map.has(id)) map.set(id, gradeLabelOf(classroom))
  }
  return map
})

const gradeNameOf = (row: ExamScore) =>
  gradeLabelOf(classroomById.value.get(row.classroomId))

const classroomNameOf = (row: ExamScore) =>
  row.classroomName ?? classroomById.value.get(row.classroomId)?.code ?? '-'

const subjectName = computed(() =>
  activeSubjectId.value
    ? (subjectById.value.get(activeSubjectId.value) ?? 'Mata Pelajaran')
    : '',
)

const gradeName = computed(() => {
  if (!activeGradeId.value) return ''
  const first = gradeScores.value[0]
  return (
    gradeLabelById.value.get(activeGradeId.value) ??
    (first ? gradeNameOf(first) : 'Tingkat')
  )
})

const classroomName = computed(() => {
  if (!activeClassroomId.value) return ''
  const row = classroomRows.value.find(
    (item) => item.id === activeClassroomId.value,
  )
  if (row) return row.name
  const classroom = classroomById.value.get(activeClassroomId.value)
  return classroom?.code ?? classroom?.name ?? 'Kelas'
})

const pageTitle = computed(() => {
  if (level.value === 'student') return classroomName.value
  if (level.value === 'classroom') return gradeName.value
  if (level.value === 'grade') return activeExamTitle.value ?? 'Nilai Ujian'
  if (level.value === 'exam') return subjectName.value
  return 'Nilai Ujian'
})

const backLabel = computed(() => {
  if (level.value === 'student') return 'Kembali ke daftar kelas'
  if (level.value === 'classroom') return 'Kembali ke daftar tingkat'
  if (level.value === 'grade') return 'Kembali ke daftar ujian'
  return 'Kembali ke daftar mapel'
})

const examScores = computed(() =>
  activeExamTitle.value
    ? scores.value.filter(
        (row) =>
          row.subjectId === activeSubjectId.value &&
          row.examTitle === activeExamTitle.value,
      )
    : [],
)

const gradeScores = computed(() =>
  activeGradeId.value
    ? examScores.value.filter((row) => row.gradeId === activeGradeId.value)
    : examScores.value,
)

const classroomScores = computed(() =>
  activeClassroomId.value
    ? gradeScores.value.filter(
        (row) => row.classroomId === activeClassroomId.value,
      )
    : gradeScores.value,
)

const subjectScores = computed(() =>
  activeSubjectId.value
    ? scores.value.filter((row) => row.subjectId === activeSubjectId.value)
    : scores.value,
)

const averageText = (value: number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

const averageOf = (rows: ExamScore[]) =>
  rows.length === 0
    ? 0
    : rows.reduce((total, row) => total + row.score, 0) / rows.length

const keywordOf = () => search.value.trim().toLocaleLowerCase('id')

const subjectRows = computed<SubjectRow[]>(() => {
  const grouped = new Map<string, ExamScore[]>()
  for (const score of scores.value) {
    const list = grouped.get(score.subjectId) ?? []
    list.push(score)
    grouped.set(score.subjectId, list)
  }
  const keyword = keywordOf()
  return [...grouped.entries()]
    .map(([id, list]) => ({
      id,
      name: subjectById.value.get(id) ?? '-',
      gradeCount: new Set(list.map((s) => gradeNameOf(s))).size,
      examCount: new Set(list.map((s) => s.examTitle)).size,
      classroomCount: new Set(list.map((s) => s.classroomId)).size,
      studentCount: new Set(list.map((s) => s.studentId)).size,
      average: averageOf(list),
    }))
    .filter(
      (row) => !keyword || row.name.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const examRows = computed<ExamRow[]>(() => {
  const grouped = new Map<string, ExamScore[]>()
  for (const score of subjectScores.value) {
    const list = grouped.get(score.examTitle) ?? []
    list.push(score)
    grouped.set(score.examTitle, list)
  }
  const keyword = keywordOf()
  return [...grouped.entries()]
    .map(([title, list]) => ({
      title,
      gradeCount: new Set(list.map((s) => gradeNameOf(s))).size,
      classroomCount: new Set(list.map((s) => s.classroomId)).size,
      studentCount: new Set(list.map((s) => s.studentId)).size,
      average: averageOf(list),
    }))
    .filter(
      (row) => !keyword || row.title.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.title.localeCompare(b.title, 'id', { numeric: true }))
})

const gradeRows = computed<GradeRow[]>(() => {
  const grouped = new Map<string, ExamScore[]>()
  for (const score of examScores.value) {
    const list = grouped.get(score.gradeId) ?? []
    list.push(score)
    grouped.set(score.gradeId, list)
  }
  const keyword = keywordOf()
  return [...grouped.entries()]
    .map(([id, list]) => ({
      id,
      name: gradeLabelById.value.get(id) ?? gradeNameOf(list[0]),
      classroomCount: new Set(list.map((s) => s.classroomId)).size,
      studentCount: new Set(list.map((s) => s.studentId)).size,
      average: averageOf(list),
    }))
    .filter(
      (row) => !keyword || row.name.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const classroomRows = computed<ClassroomRow[]>(() => {
  const grouped = new Map<string, ExamScore[]>()
  for (const score of gradeScores.value) {
    const list = grouped.get(score.classroomId) ?? []
    list.push(score)
    grouped.set(score.classroomId, list)
  }
  const keyword = keywordOf()
  return [...grouped.entries()]
    .map(([id, list]) => ({
      id,
      name: classroomNameOf(list[0]),
      studentCount: new Set(list.map((s) => s.studentId)).size,
      average: averageOf(list),
    }))
    .filter(
      (row) => !keyword || row.name.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const studentRows = computed<ExamScore[]>(() => {
  const keyword = keywordOf()
  return classroomScores.value
    .filter(
      (row) =>
        !keyword ||
        (row.studentName ?? '').toLocaleLowerCase('id').includes(keyword) ||
        (row.studentNis ?? '').toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id', {
        numeric: true,
      }),
    )
})

const levelRows = computed<DrillRow[]>(() => {
  if (level.value === 'student') return studentRows.value
  if (level.value === 'classroom') return classroomRows.value
  if (level.value === 'grade') return gradeRows.value
  if (level.value === 'exam') return examRows.value
  return subjectRows.value
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return levelRows.value.slice(start, start + pageSize.value)
})

const currentItemLabel = computed(() => {
  if (level.value === 'student') return 'nilai'
  if (level.value === 'classroom') return 'kelas'
  if (level.value === 'grade') return 'tingkat'
  if (level.value === 'exam') return 'ujian'
  return 'mapel'
})

const searchLabel = computed(() => {
  if (level.value === 'student') return 'Cari siswa'
  if (level.value === 'classroom') return 'Cari kelas'
  if (level.value === 'grade') return 'Cari tingkat'
  if (level.value === 'exam') return 'Cari ujian'
  return 'Cari mata pelajaran'
})

const emptyMessage = computed(() => {
  if (search.value.trim()) {
    return `Tidak ada ${currentItemLabel.value} yang cocok dengan pencarian.`
  }
  if (level.value === 'student') return 'Belum ada nilai untuk kelas ini.'
  if (level.value === 'classroom') return 'Belum ada kelas untuk tingkat ini.'
  if (level.value === 'grade') return 'Belum ada tingkat untuk ujian ini.'
  if (level.value === 'exam') {
    return 'Belum ada ujian untuk mata pelajaran ini.'
  }
  return 'Belum ada nilai ujian yang terkirim untuk filter ini.'
})

const nisnByStudent = ref(new Map<string, string>())

const nisnOf = (row: ExamScore) => nisnByStudent.value.get(row.studentId) ?? '-'

async function loadNisn() {
  const classroomIds = [
    ...new Set(studentRows.value.map((row) => row.classroomId)),
  ]
  const termId = semesterId.value || studentRows.value[0]?.semesterId
  if (level.value !== 'student' || !termId || classroomIds.length === 0) {
    nisnByStudent.value = new Map()
    return
  }
  const pages = await Promise.all(
    classroomIds.map((classroomId) =>
      studentApi.getStudents({
        classroomId,
        semesterId: termId,
        limit: PAGINATION.REFERENCE_LIMIT,
      }),
    ),
  )
  const map = new Map<string, string>()
  for (const page of pages) {
    for (const student of page.data?.data ?? []) {
      if (student.nisn) map.set(student.id, student.nisn)
    }
  }
  nisnByStudent.value = map
}

watch(
  [level, activeSubjectId, activeExamTitle, activeGradeId, semesterId, scores],
  () => void loadNisn(),
)

function pushDrill(query: Record<string, string>) {
  void router.push({ path: '/nilai-ujian', query })
}

function drillToSubject(id: string) {
  pushDrill({ mapel: id })
}

function drillToExam(title: string) {
  if (!activeSubjectId.value) return
  pushDrill({ mapel: activeSubjectId.value, ujian: title })
}

function drillToGrade(id: string) {
  if (!activeSubjectId.value || !activeExamTitle.value) return
  pushDrill({
    mapel: activeSubjectId.value,
    ujian: activeExamTitle.value,
    tingkat: id,
  })
}

function drillToClassroom(id: string) {
  if (!activeSubjectId.value || !activeExamTitle.value || !activeGradeId.value)
    return
  pushDrill({
    mapel: activeSubjectId.value,
    ujian: activeExamTitle.value,
    tingkat: activeGradeId.value,
    kelas: id,
  })
}

function goBack() {
  if (level.value === 'student') {
    drillToGrade(activeGradeId.value ?? '')
    return
  }
  if (level.value === 'classroom') {
    drillToExam(activeExamTitle.value ?? '')
    return
  }
  if (level.value === 'grade') {
    drillToSubject(activeSubjectId.value ?? '')
    return
  }
  pushDrill({})
}

function openRow(row: DrillRow) {
  if (level.value === 'subject') {
    drillToSubject((row as SubjectRow).id)
    return
  }
  if (level.value === 'exam') {
    drillToExam((row as ExamRow).title)
    return
  }
  if (level.value === 'grade') {
    drillToGrade((row as GradeRow).id)
    return
  }
  if (level.value === 'classroom') {
    drillToClassroom((row as ClassroomRow).id)
  }
}

const subjectColumns = computed<ColumnDef<SubjectRow>[]>(() => [
  {
    accessorKey: 'name',
    header: 'Mata Pelajaran',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    accessorKey: 'examCount',
    header: 'Jumlah Ujian',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Ujian',
      mobileValue: (row: SubjectRow) => row.examCount,
    },
    cell: ({ row }) => row.original.examCount,
  },
  {
    accessorKey: 'gradeCount',
    header: 'Jumlah Tingkat',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Tingkat',
      mobileValue: (row: SubjectRow) => `${row.gradeCount} tingkat`,
    },
    cell: ({ row }) => `${row.original.gradeCount} tingkat`,
  },
  {
    accessorKey: 'classroomCount',
    header: 'Jumlah Kelas',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Kelas',
      mobileValue: (row: SubjectRow) => `${row.classroomCount} kelas`,
    },
    cell: ({ row }) => `${row.original.classroomCount} kelas`,
  },
  {
    accessorKey: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: SubjectRow) => `${row.studentCount} siswa`,
    },
    cell: ({ row }) => `${row.original.studentCount} siswa`,
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: SubjectRow) => averageText(row.average),
    },
    cell: ({ row }) => averageText(row.original.average),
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
        onView: () => drillToSubject(row.original.id),
      }),
  },
])

const examColumns = computed<ColumnDef<ExamRow>[]>(() => [
  {
    id: 'title',
    header: 'Ujian',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.title,
  },
  {
    accessorKey: 'gradeCount',
    header: 'Jumlah Tingkat',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Tingkat',
      mobileValue: (row: ExamRow) => `${row.gradeCount} tingkat`,
    },
    cell: ({ row }) => `${row.original.gradeCount} tingkat`,
  },
  {
    accessorKey: 'classroomCount',
    header: 'Jumlah Kelas',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Kelas',
      mobileValue: (row: ExamRow) => `${row.classroomCount} kelas`,
    },
    cell: ({ row }) => `${row.original.classroomCount} kelas`,
  },
  {
    accessorKey: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: ExamRow) => `${row.studentCount} siswa`,
    },
    cell: ({ row }) => `${row.original.studentCount} siswa`,
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: ExamRow) => averageText(row.average),
    },
    cell: ({ row }) => averageText(row.original.average),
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
        onView: () => drillToExam(row.original.title),
      }),
  },
])

const gradeColumns = computed<ColumnDef<GradeRow>[]>(() => [
  {
    accessorKey: 'name',
    header: 'Tingkat',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    accessorKey: 'classroomCount',
    header: 'Jumlah Kelas',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Kelas',
      mobileValue: (row: GradeRow) => `${row.classroomCount} kelas`,
    },
    cell: ({ row }) => `${row.original.classroomCount} kelas`,
  },
  {
    accessorKey: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: GradeRow) => `${row.studentCount} siswa`,
    },
    cell: ({ row }) => `${row.original.studentCount} siswa`,
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: GradeRow) => averageText(row.average),
    },
    cell: ({ row }) => averageText(row.original.average),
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
        onView: () => drillToGrade(row.original.id),
      }),
  },
])

const classroomColumns = computed<ColumnDef<ClassroomRow>[]>(() => [
  {
    accessorKey: 'name',
    header: 'Kelas',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    accessorKey: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: ClassroomRow) => `${row.studentCount} siswa`,
    },
    cell: ({ row }) => `${row.original.studentCount} siswa`,
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: ClassroomRow) => averageText(row.average),
    },
    cell: ({ row }) => averageText(row.original.average),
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
        onView: () => drillToClassroom(row.original.id),
      }),
  },
])

const columns = computed<ColumnDef<DrillRow>[]>(() => {
  if (level.value === 'student') {
    return buildScoreColumns({
      gradeName: gradeNameOf,
      nisn: nisnOf,
    }) as ColumnDef<DrillRow>[]
  }
  if (level.value === 'classroom') {
    return classroomColumns.value as ColumnDef<DrillRow>[]
  }
  if (level.value === 'grade') {
    return gradeColumns.value as ColumnDef<DrillRow>[]
  }
  if (level.value === 'exam') {
    return examColumns.value as ColumnDef<DrillRow>[]
  }
  return subjectColumns.value as ColumnDef<DrillRow>[]
})

useBreadcrumbs(() => [
  { title: 'Penilaian', href: '#' },
  { title: 'Ujian', href: '#' },
  { title: 'Nilai Ujian', href: '/nilai-ujian' },
  ...(activeSubjectId.value
    ? [
        {
          title: subjectName.value,
          href: `/nilai-ujian?mapel=${activeSubjectId.value}`,
        },
      ]
    : []),
  ...(activeExamTitle.value
    ? [
        {
          title: activeExamTitle.value,
          href: `/nilai-ujian?mapel=${activeSubjectId.value}&ujian=${encodeURIComponent(activeExamTitle.value)}`,
        },
      ]
    : []),
  ...(activeGradeId.value ? [{ title: gradeName.value, href: '#' }] : []),
  ...(activeClassroomId.value
    ? [{ title: classroomName.value, href: '#' }]
    : []),
])

watch([semesterId, search, level], () => {
  page.value = 1
})

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

async function loadLookups() {
  const [classroomRes, subjectRes] = await Promise.all([
    classroomApi.getClassrooms({ limit: PAGINATION.REFERENCE_LIMIT }),
    subjectApi.getSubjects({ limit: PAGINATION.REFERENCE_LIMIT }),
  ])
  classrooms.value = classroomRes.data?.data ?? []
  subjects.value = subjectRes.data?.data ?? []
}

async function loadSemester() {
  if (semesterId.value) return
  try {
    const response = await semesterApi.getSemesters({
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    const list = response.data?.data ?? []
    const chosen = list.find((item) => item.isActive) ?? list[0]
    if (chosen) semesterId.value = chosen.id
  } catch {
    semesterId.value = ''
  }
}

onMounted(() => {
  void loadLookups()
  void loadSemester()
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
            :label="backLabel"
            @click="goBack"
          />
          <CardTitle class="font-semibold">{{ pageTitle }}</CardTitle>
        </div>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto pt-2 px-4 pb-4"
      >
        <div
          v-if="listError"
          class="space-y-3 rounded-md border p-4"
          role="alert"
        >
          <p class="text-control">
            {{ listError }}
          </p>
          <Button
            variant="outline"
            @click="refresh()"
          >
            Coba lagi
          </Button>
        </div>
        <DataTable
          v-else
          mobile="cards"
          :columns="columns"
          :data="level === 'student' ? levelRows : pagedRows"
          :page="page"
          :page-size="pageSize"
          :total-items="levelRows.length"
          :hide-per-page="level === 'student'"
          :hide-pagination="level === 'student'"
          :is-loading="loading"
          :item-label="currentItemLabel"
          :row-clickable="() => level !== 'student'"
          @row-click="openRow"
          @update:page="page = $event"
          @update:page-size="changePageSize"
        >
          <template
            v-if="level === 'subject'"
            #filters
          >
            <AcademicPeriodFilter v-model:semester-id="semesterId" />
          </template>
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              :label="searchLabel"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              :label="searchLabel"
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
              Filter
            </Button>
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <Dialog
      v-if="level === 'subject'"
      v-model:open="filterOpen"
    >
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>Filter Nilai Ujian</DialogTitle>
          <DialogDescription>
            Pilih tahun ajaran dan semester untuk menampilkan nilai ujian.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="semesterId"
            full-width
          />
        </DialogBody>
        <DialogFooter standard>
          <Button @click="filterOpen = false"> Tutup </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
