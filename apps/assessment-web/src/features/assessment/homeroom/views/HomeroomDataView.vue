<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { ChevronLeft, ChevronRight, Filter } from '@lucide/vue'
import { toast } from 'vue-sonner'
import {
  ActionCell,
  AppCombobox,
  BackButton,
  DataTable,
  DataTableEmpty,
} from '@mts241alikhlash/ui'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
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
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import HomeroomFilters from '../components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../components/HomeroomFilterDialog.vue'
import HomeroomStudentForm, {
  type StudentSubjectScore,
} from '../components/HomeroomStudentForm.vue'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'
import type { StudentBiodata } from '../../rapor-format/api/raporFormatApi'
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

const route = useRoute()
const router = useRouter()

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const filterOpen = ref(false)
const form = ref<{ go: (enrollmentId: string | null) => void } | null>(null)

const classes = ref<ClassData[]>([])
const loading = ref(false)
const saving = ref(false)
const subjects = ref<FinalScoreSubject[]>([])
const legger = ref<Legger['students']>([])
const ledgerSubjectList = ref<Legger['subjects']>([])
const biodata = ref<Map<string, StudentBiodata>>(new Map())

const queryValue = (name: string) => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}
const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)

const studentId = computed(() =>
  classroomId.value ? queryValue('student') : null,
)

const level = computed<'student' | 'detail'>(() =>
  studentId.value ? 'detail' : 'student',
)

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

const classroomOption = computed(() =>
  classroomOptions.value.find((option) => option.id === classroomId.value),
)

const editing = computed(
  () => rows.value.find((row) => row.enrollmentId === studentId.value) ?? null,
)

const studentScores = computed<StudentSubjectScore[]>(() => {
  const finalOf = new Map(subjects.value.map((s) => [s.subjectId, s]))
  const order =
    ledgerSubjectList.value.length > 0
      ? ledgerSubjectList.value
      : subjects.value.map((s) => ({
          subjectId: s.subjectId,
          name: s.name,
          group: null,
        }))
  return order.map((subject) => {
    const found = finalOf
      .get(subject.subjectId)
      ?.students.find((s) => s.enrollmentId === studentId.value)
    return {
      subjectId: subject.subjectId,
      name: subject.name,
      group: subject.group,
      score: found?.score ?? null,
      predicate: found?.predicate ?? null,
      isComplete: found?.isComplete ?? null,
    }
  })
})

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
  const identity = await raporFormatApi
    .getIdentity(id, selectedSemesterId.value)
    .catch(() => null)
  biodata.value = new Map(
    (identity?.data.data.students ?? []).flatMap((s) =>
      s.biodata ? [[s.enrollmentId, s.biodata] as const] : [],
    ),
  )
  subjects.value =
    final.status === 'fulfilled' ? final.value.data.data.subjects : []
  ledgerSubjectList.value =
    ledger.status === 'fulfilled' ? ledger.value.data.data.subjects : []
  legger.value =
    ledger.status === 'fulfilled' ? ledger.value.data.data.students : []
}

function openStudent(enrollmentId: string) {
  void router.push({ path: BASE, query: { student: enrollmentId } })
}

const pageTitle = 'Data Rapor'

const position = computed(() =>
  rows.value.findIndex((row) => row.enrollmentId === studentId.value),
)
const previousId = computed(
  () => rows.value[position.value - 1]?.enrollmentId ?? null,
)
const nextId = computed(
  () => rows.value[position.value + 1]?.enrollmentId ?? null,
)
const studentOptions = computed(() =>
  rows.value.map((row) => ({
    value: row.enrollmentId,
    label: row.studentName ?? '-',
  })),
)
const goTo = (id: string | null) => form.value?.go(id)

function goBack() {
  void router.push({ path: BASE })
}

useBreadcrumbs(() => [
  { title: 'Wali Kelas', href: '#' },
  { title: 'Data Rapor', href: BASE },
  ...(studentId.value
    ? [{ title: editing.value?.studentName ?? 'Siswa', href: '#' }]
    : []),
])

const isEvenSemester = computed(
  () => classes.value[0]?.data.isEvenSemester ?? false,
)

const cocurricularActivityCount = computed(
  () => classes.value[0]?.data.cocurricularActivityCount ?? 0,
)

const completeness = (row: StudentRow) => {
  const filled = [
    ...PERSONALITY_FIELDS.map((field) => row[field] !== null),
    cocurricularActivityCount.value > 0 &&
      row.cocurriculars.length === cocurricularActivityCount.value,
    Boolean(row.homeroomNote?.trim()),
    ...(isEvenSemester.value ? [row.promotionStatus !== null] : []),
  ]
  return { done: filled.filter(Boolean).length, total: filled.length }
}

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
    accessorFn: (row) => row.studentName ?? '',
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  text('nis', 'NIS', (row) => row.studentNis ?? '-'),
  text('nisn', 'NISN', (row) => row.studentNisn ?? '-'),
  text('gender', 'L/P', (row) =>
    row.gender === 'MALE' ? 'L' : row.gender === 'FEMALE' ? 'P' : '-',
  ),
  text('completeness', 'Kelengkapan', (row) => {
    const { done, total } = completeness(row)
    return done === total ? 'Lengkap' : `${done} dari ${total} terisi`
  }),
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
      }),
  },
])

const emptyMessage = computed(() => {
  if (classroomOptions.value.length === 0) {
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  }
  if (!classroomId.value) return 'Pilih tingkat dan kelas terlebih dahulu.'
  return 'Belum ada siswa di kelas ini.'
})

async function load() {
  const id = classroomId.value
  if (!id) {
    classes.value = []
    return
  }
  loading.value = true
  try {
    classes.value = [
      {
        classroomId: id,
        code: classroomOption.value?.code ?? '',
        data: (
          await homeroomApi.getData(id, selectedSemesterId.value || undefined)
        ).data.data,
      },
    ]
  } catch {
    classes.value = []
  } finally {
    loading.value = false
  }
}

async function save(student: HomeroomStudent) {
  const target = current.value
  if (!target) return
  const {
    no: _no,
    classroomId: _classroomId,
    classroomCode: _classroomCode,
    achievements: _achievements,
    cocurriculars: _cocurriculars,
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
        ? {
            ...record,
            achievements: item.achievements,
            cocurriculars: item.cocurriculars,
          }
        : item,
    )
    toast.success('Data rapor disimpan.')
  } finally {
    saving.value = false
  }
}

watch(
  classroomOptions,
  (options) => {
    if (
      selectedClassroomId.value === EVERY_CLASSROOM &&
      selectedGradeId.value === EVERY_GRADE &&
      options.length === 1
    ) {
      selectedGradeId.value = options[0].gradeId ?? EVERY_GRADE
      selectedClassroomId.value = options[0].id
    }
  },
  { immediate: true },
)
watch(
  classroomId,
  (id) => {
    if (!id && queryValue('student')) void router.replace({ path: BASE })
  },
  { immediate: true },
)
watch([classroomId, selectedSemesterId], () => void load(), {
  immediate: true,
})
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
            v-if="level === 'detail'"
            label="Kembali ke daftar siswa"
            @click="goBack"
          />
          <CardTitle size="lg">{{ pageTitle }}</CardTitle>
        </div>
        <div
          v-if="level === 'detail' && editing"
          class="flex shrink-0 items-center gap-2"
        >
          <Button
            variant="outline"
            size="icon"
            aria-label="Siswa sebelumnya"
            :disabled="!previousId"
            @click="goTo(previousId)"
          >
            <ChevronLeft />
          </Button>
          <AppCombobox
            :clearable="false"
            class="w-56"
            :model-value="editing.enrollmentId"
            :options="studentOptions"
            aria-label="Pilih siswa"
            placeholder="Pilih siswa"
            search-placeholder="Cari siswa..."
            empty-text="Siswa tidak ditemukan."
            @update:model-value="(v: string | null) => goTo(v)"
          />
          <Button
            variant="outline"
            size="icon"
            aria-label="Siswa berikutnya"
            :disabled="!nextId"
            @click="goTo(nextId)"
          >
            <ChevronRight />
          </Button>
        </div>
      </CardHeader>

      <HomeroomStudentForm
        v-if="level === 'detail' && editing"
        ref="form"
        :student="editing"
        :students="rows"
        :scores="studentScores"
        :summary="studentSummary"
        :is-even-semester="isEvenSemester"
        :saving="saving"
        :student-nisn="studentNisn"
        :biodata="biodata.get(editing.enrollmentId) ?? null"
        @save="save"
        @select="openStudent"
      />

      <CardContent
        v-else
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="rows"
          :is-loading="loading"
          item-label="siswa"
          filter-column="name"
          filter-placeholder="Cari nama siswa"
          hide-pagination
          :row-clickable="() => true"
          @row-click="(row: StudentRow) => openStudent(row.enrollmentId)"
        >
          <template #filters>
            <HomeroomFilters
              v-model:semester-id="selectedSemesterId"
              v-model:grade-id="selectedGradeId"
              v-model:classroom-id="selectedClassroomId"
              :semesters="semesters"
              :grade-options="gradeOptions"
              :classrooms="classroomOptions"
              without-all
            />
          </template>
          <template #mobile-filter>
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
        v-if="level !== 'detail'"
        plain
      />
    </Card>

    <HomeroomFilterDialog
      v-model:open="filterOpen"
      v-model:semester-id="selectedSemesterId"
      v-model:grade-id="selectedGradeId"
      v-model:classroom-id="selectedClassroomId"
      :semesters="semesters"
      :grade-options="gradeOptions"
      :classrooms="classroomOptions"
      without-all
    />
  </div>
</template>
