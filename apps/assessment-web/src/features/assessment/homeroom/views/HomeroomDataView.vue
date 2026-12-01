<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { Printer } from '@lucide/vue'
import { toast } from 'vue-sonner'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
} from '@mts241alikhlash/ui'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  homeroomApi,
  type HomeroomData,
  type HomeroomStudent,
  type Legger,
} from '../api/homeroomApi'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import HomeroomStudentForm, {
  type StudentSubjectScore,
} from '../components/HomeroomStudentForm.vue'
import { finalScoreApi } from '../../final-score/api/finalScoreApi'
import type { FinalScoreSubject } from '../../final-score/api/finalScoreApi'

interface ClassData {
  classroomId: string
  code: string
  data: HomeroomData
}

type StudentRow = HomeroomStudent & {
  no: number
  classroomId: string
  classroomCode: string
}

const PERSONALITY_FIELDS = [
  'worshipConduct',
  'moralConduct',
  'diligence',
] as const

const BASE = '/class-teacher/report-data'

interface GroupRow {
  id: string
  name: string
  classroomCount: number
  studentCount: number
}

const route = useRoute()
const router = useRouter()

const { semesters, classroomOptions, selectedSemesterId, loadSemesters } =
  useHomeroomClassroom()

const classes = ref<ClassData[]>([])
const loading = ref(false)
const saving = ref(false)
const subjects = ref<FinalScoreSubject[]>([])
const legger = ref<Legger['students']>([])

const queryValue = (name: string) => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}
const gradeId = computed(() => queryValue('grade'))
const classroomId = computed(() =>
  gradeId.value ? queryValue('classroom') : null,
)

const studentId = computed(() =>
  classroomId.value ? queryValue('student') : null,
)

const level = computed<'grade' | 'classroom' | 'student' | 'detail'>(() => {
  if (studentId.value) return 'detail'
  if (classroomId.value) return 'student'
  if (gradeId.value) return 'classroom'
  return 'grade'
})

const current = computed(() =>
  classes.value.find((item) => item.classroomId === classroomId.value),
)

const rows = computed<StudentRow[]>(() =>
  (current.value?.data.students ?? []).map((student, index) => ({
    ...student,
    no: index + 1,
    classroomId: current.value?.classroomId ?? '',
    classroomCode: current.value?.code ?? '',
  })),
)

const studentCountOf = (id: string) =>
  classes.value.find((item) => item.classroomId === id)?.data.students.length ??
  0

const gradeRows = computed<GroupRow[]>(() => {
  const groups = new Map<string, GroupRow & { order: number }>()
  for (const c of classroomOptions.value) {
    const id = c.gradeId ?? '-'
    const group = groups.get(id) ?? {
      id,
      name: gradeText(c.gradeName),
      order: c.gradeLevel ?? 0,
      classroomCount: 0,
      studentCount: 0,
    }
    group.classroomCount += 1
    group.studentCount += studentCountOf(c.id)
    groups.set(id, group)
  }
  return [...groups.values()].sort((x, y) => x.order - y.order)
})

const classRows = computed<GroupRow[]>(() =>
  classroomOptions.value
    .filter((c) => (c.gradeId ?? '-') === gradeId.value)
    .map((c) => ({
      id: c.id,
      name: c.code,
      classroomCount: 1,
      studentCount: studentCountOf(c.id),
    }))
    .sort((x, y) => x.name.localeCompare(y.name, 'id', { numeric: true })),
)

const groupRows = computed(() =>
  level.value === 'grade' ? gradeRows.value : classRows.value,
)

const gradeName = computed(
  () => gradeRows.value.find((g) => g.id === gradeId.value)?.name ?? '-',
)
const classroomCode = computed(() => current.value?.code ?? '-')

const editing = computed(
  () => rows.value.find((row) => row.enrollmentId === studentId.value) ?? null,
)

const studentScores = computed<StudentSubjectScore[]>(() =>
  subjects.value.map((subject) => {
    const found = subject.students.find(
      (s) => s.enrollmentId === studentId.value,
    )
    return {
      subjectId: subject.subjectId,
      name: subject.name,
      score: found?.score ?? null,
      predicate: found?.predicate ?? null,
      isComplete: found?.isComplete ?? null,
    }
  }),
)

const studentNisn = computed(
  () =>
    subjects.value
      .flatMap((subject) => subject.students)
      .find((s) => s.enrollmentId === studentId.value)?.studentNisn ?? null,
)

const studentSummary = computed(() => {
  const found = legger.value.find((s) => s.enrollmentId === studentId.value)
  return {
    total: found?.total ?? 0,
    average: found?.average ?? null,
    rank: found?.rank ?? null,
  }
})

async function loadScores() {
  const id = classroomId.value
  if (!id || !selectedSemesterId.value) return
  const [final, ledger] = await Promise.allSettled([
    finalScoreApi.getClassroom(id, selectedSemesterId.value),
    homeroomApi.getLegger(id, selectedSemesterId.value),
  ])
  subjects.value =
    final.status === 'fulfilled' ? final.value.data.data.subjects : []
  legger.value =
    ledger.status === 'fulfilled' ? ledger.value.data.data.students : []
}

function openStudent(enrollmentId: string) {
  void router.push({
    path: BASE,
    query: {
      grade: gradeId.value ?? '',
      classroom: classroomId.value ?? '',
      student: enrollmentId,
    },
  })
}

const pageTitle = computed(() => {
  if (level.value === 'detail') return editing.value?.studentName ?? 'Siswa'
  if (level.value === 'student') return `Kelas ${classroomCode.value}`
  if (level.value === 'classroom') return `Tingkat ${gradeName.value}`
  return 'Data Rapor'
})

const countColumn = (
  id: 'classroomCount' | 'studentCount',
  header: string,
  unit: string,
): ColumnDef<GroupRow> => ({
  id,
  header,
  meta: {
    align: 'center',
    mobileLabel: header,
    mobileValue: (row: GroupRow) => `${row[id]} ${unit}`,
  },
  cell: ({ row }) => `${row.original[id]} ${unit}`,
})

const groupColumns = computed<ColumnDef<GroupRow>[]>(() => [
  {
    id: 'name',
    header: level.value === 'grade' ? 'Tingkat' : 'Kelas',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  ...(level.value === 'grade'
    ? [countColumn('classroomCount', 'Jumlah Kelas', 'kelas')]
    : []),
  countColumn('studentCount', 'Jumlah Siswa', 'siswa'),
])

function openGroup(row: GroupRow) {
  void router.push({
    path: BASE,
    query:
      level.value === 'grade'
        ? { grade: row.id }
        : { grade: gradeId.value ?? '', classroom: row.id },
  })
}

function goBack() {
  const grade = gradeId.value ?? ''
  const query: Record<string, string> =
    level.value === 'detail'
      ? { grade: grade, classroom: classroomId.value ?? '' }
      : level.value === 'student'
        ? { grade: grade }
        : {}
  void router.push({ path: BASE, query })
}

useBreadcrumbs(() => [
  { title: 'Wali Kelas', href: '#' },
  { title: 'Data Rapor', href: BASE },
  ...(gradeId.value
    ? [
        {
          title: `Tingkat ${gradeName.value}`,
          href: `${BASE}?grade=${gradeId.value}`,
        },
      ]
    : []),
  ...(classroomId.value
    ? [
        {
          title: `Kelas ${classroomCode.value}`,
          href: `${BASE}?grade=${gradeId.value}&classroom=${classroomId.value}`,
        },
      ]
    : []),
  ...(studentId.value
    ? [{ title: editing.value?.studentName ?? 'Siswa', href: '#' }]
    : []),
])

const isEvenSemester = computed(
  () => classes.value[0]?.data.isEvenSemester ?? false,
)

const text = (
  id: string,
  header: string,
  read: (row: StudentRow) => string | number,
  align: 'left' | 'center' = 'center',
): ColumnDef<StudentRow> => ({
  id,
  header,
  meta: { align, mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const columns = computed<ColumnDef<StudentRow>[]>(() => [
  {
    id: 'no',
    header: 'No',
    meta: { align: 'center', mobile: 'hide' },
    cell: ({ row }) => row.original.no,
  },
  {
    id: 'name',
    header: 'Nama',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  text('nis', 'NIS', (row) => row.studentNis ?? '-'),
  text(
    'extracurriculars',
    'Ekstrakurikuler',
    (row) => row.extracurriculars.map((item) => item.name).join(', ') || '-',
    'left',
  ),
  text(
    'personality',
    'Kepribadian',
    (row) =>
      `${PERSONALITY_FIELDS.filter((field) => row[field] !== null).length}/${PERSONALITY_FIELDS.length}`,
  ),
  text('sick', 'S', (row) => row.sickDays),
  text('excused', 'I', (row) => row.excusedDays),
  text('absent', 'A', (row) => row.absentDays),
  text('note', 'Catatan', (row) => (row.homeroomNote ? 'Ada' : '-')),
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        editLabel: 'Ubah',
        hideDelete: true,
        onEdit: () => openStudent(row.original.enrollmentId),
        items: [
          {
            label: 'Cetak Rapor',
            icon: Printer,
            onClick: () => void printStudent(row.original),
          },
        ],
      }),
  },
])

const emptyMessage = computed(() =>
  classroomOptions.value.length === 0
    ? 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
    : 'Belum ada siswa di kelas ini.',
)

async function load() {
  const targets = classroomOptions.value
  if (targets.length === 0) {
    classes.value = []
    return
  }
  loading.value = true
  try {
    classes.value = await Promise.all(
      targets.map(async (classroom) => ({
        classroomId: classroom.id,
        code: classroom.code,
        data: (
          await homeroomApi.getData(
            classroom.id,
            selectedSemesterId.value || undefined,
          )
        ).data.data,
      })),
    )
  } catch {
    classes.value = []
  } finally {
    loading.value = false
  }
}

async function save(student: HomeroomStudent, andNext: boolean) {
  const target = current.value
  if (!target) return
  const {
    no: _no,
    classroomId: _classroomId,
    classroomCode: _classroomCode,
    achievements: _achievements,
    ...record
  } = student as StudentRow
  saving.value = true
  try {
    await homeroomApi.saveData(
      target.classroomId,
      [record],
      selectedSemesterId.value || undefined,
    )
    target.data.students = target.data.students.map((item) =>
      item.enrollmentId === record.enrollmentId
        ? { ...record, achievements: item.achievements }
        : item,
    )
    toast.success('Data rapor disimpan.')
    const index = target.data.students.findIndex(
      (item) => item.enrollmentId === record.enrollmentId,
    )
    const next = target.data.students[index + 1]
    if (andNext && next) openStudent(next.enrollmentId)
  } finally {
    saving.value = false
  }
}

function openPdf(blob: Blob) {
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

async function printClass() {
  const res = await raporFormatApi.downloadClassPdf(
    classroomId.value ?? '',
    selectedSemesterId.value || undefined,
  )
  openPdf(res.data)
}

async function printStudent(row: StudentRow) {
  const res = await raporFormatApi.downloadStudentPdf(
    row.classroomId,
    row.enrollmentId,
  )
  openPdf(res.data)
}

watch(classroomOptions, () => void load())
watch([classroomId, selectedSemesterId], () => void loadScores(), {
  immediate: true,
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
            v-if="level !== 'grade'"
            :label="
              level === 'detail'
                ? 'Kembali ke daftar siswa'
                : level === 'student'
                  ? 'Kembali ke daftar kelas'
                  : 'Kembali ke daftar tingkat'
            "
            @click="goBack"
          />
          <CardTitle size="lg">{{ pageTitle }}</CardTitle>
        </div>
        <Button
          v-if="level === 'student'"
          variant="outline"
          class="shrink-0"
          :disabled="rows.length === 0"
          @click="printClass"
        >
          <Printer />
          Cetak Rapor Kelas
        </Button>
      </CardHeader>

      <HomeroomStudentForm
        v-if="level === 'detail' && editing"
        :student="editing"
        :students="rows"
        :scores="studentScores"
        :summary="studentSummary"
        :is-even-semester="isEvenSemester"
        :saving="saving"
        :grade-name="gradeName"
        :classroom-code="classroomCode"
        :student-nisn="studentNisn"
        @save="save"
        @select="openStudent"
        @print="printStudent(editing)"
      />

      <CardContent
        v-else
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          v-if="level === 'student'"
          mobile="cards"
          :columns="columns"
          :data="rows"
          :is-loading="loading"
          item-label="siswa"
          hide-pagination
          :row-clickable="() => true"
          @row-click="(row: StudentRow) => openStudent(row.enrollmentId)"
        >
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>

        <DataTable
          v-else
          mobile="cards"
          :columns="groupColumns"
          :data="groupRows"
          :is-loading="loading"
          :item-label="level === 'grade' ? 'tingkat' : 'kelas'"
          hide-pagination
          :row-clickable="() => true"
          @row-click="openGroup"
        >
          <template #filters>
            <AcademicPeriodFilter
              v-model:semester-id="selectedSemesterId"
              :semesters="semesters"
            />
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter
        v-if="level !== 'detail'"
        plain
      />
    </Card>
  </div>
</template>
