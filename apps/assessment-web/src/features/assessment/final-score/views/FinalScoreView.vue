<script setup lang="ts">
import { computed, h, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter } from '@lucide/vue'
import {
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
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { EVERY_SUBJECT } from '@/features/lookup/teaching-assignment'
import HomeroomFilters from '../../homeroom/components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../../homeroom/components/HomeroomFilterDialog.vue'
import { useHomeroomClassroom } from '../../homeroom/composables/useHomeroomClassroom'
import {
  finalScoreApi,
  type ClassFinalScores,
  type FinalScoreStudent,
} from '../api/finalScoreApi'

interface SubjectClassRow {
  key: string
  classroomId: string
  classroomCode: string
  gradeName: string
  subjectId: string
  subjectName: string
  passingScore: number
  studentCount: number
  average: number | null
  incomplete: number
}

type StudentRow = FinalScoreStudent & { no: number }

const route = useRoute()
const router = useRouter()
const filterId = useId()

const {
  semesters,
  gradeOptions,
  classroomOptions,
  targetClassrooms,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom(finalScoreApi.getClassrooms)

const classes = ref<
  { code: string; gradeName: string; data: ClassFinalScores }[]
>([])
const loading = ref(false)
const filterOpen = ref(false)
const search = ref('')
const selectedSubjectId = ref(EVERY_SUBJECT)

const queryValue = (name: string) => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}
const detailClassroomId = computed(() => queryValue('kelas'))
const detailSubjectId = computed(() => queryValue('mapel'))
const isDetail = computed(
  () => detailClassroomId.value !== null && detailSubjectId.value !== null,
)

const number = (value: number | null) =>
  value === null
    ? '-'
    : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

const subjectOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const { data } of classes.value) {
    for (const subject of data.subjects)
      seen.set(subject.subjectId, subject.name)
  }
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'id'))
})

const listRows = computed<SubjectClassRow[]>(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return classes.value
    .flatMap(({ code, gradeName, data }) =>
      data.subjects.map((subject) => {
        const scored = subject.students.filter((s) => s.score !== null)
        return {
          key: `${data.classroomId}:${subject.subjectId}`,
          classroomId: data.classroomId,
          classroomCode: code,
          gradeName,
          subjectId: subject.subjectId,
          subjectName: subject.name,
          passingScore: subject.passingScore,
          studentCount: subject.students.length,
          average:
            scored.length === 0
              ? null
              : scored.reduce((sum, s) => sum + (s.score ?? 0), 0) /
                scored.length,
          incomplete: subject.students.filter((s) => s.isComplete === false)
            .length,
        }
      }),
    )
    .filter(
      (row) =>
        (selectedSubjectId.value === EVERY_SUBJECT ||
          row.subjectId === selectedSubjectId.value) &&
        (!keyword ||
          row.subjectName.toLocaleLowerCase('id').includes(keyword) ||
          row.classroomCode.toLocaleLowerCase('id').includes(keyword)),
    )
})

const detail = computed(() => {
  const entry = classes.value.find(
    (item) => item.data.classroomId === detailClassroomId.value,
  )
  const subject = entry?.data.subjects.find(
    (item) => item.subjectId === detailSubjectId.value,
  )
  return entry && subject ? { code: entry.code, subject } : null
})

const studentRows = computed<StudentRow[]>(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return (detail.value?.subject.students ?? [])
    .map((student, index) => ({ ...student, no: index + 1 }))
    .filter(
      (row) =>
        !keyword ||
        (row.studentName ?? '').toLocaleLowerCase('id').includes(keyword) ||
        (row.studentNis ?? '').includes(keyword),
    )
})

const pageTitle = computed(() =>
  isDetail.value && detail.value
    ? `${detail.value.subject.name} · ${detail.value.code}`
    : 'Nilai Akhir',
)

function openDetail(row: SubjectClassRow) {
  void router.push({
    path: '/rapor/nilai-akhir',
    query: { kelas: row.classroomId, mapel: row.subjectId },
  })
}

function goBack() {
  void router.push({ path: '/rapor/nilai-akhir' })
}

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

const listColumns: ColumnDef<SubjectClassRow>[] = [
  {
    id: 'subject',
    header: 'Mata Pelajaran',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.subjectName,
  },
  {
    id: 'grade',
    header: 'Tingkat',
    meta: {
      align: 'center',
      mobileLabel: 'Tingkat',
      mobileValue: (row: SubjectClassRow) => row.gradeName,
    },
    cell: ({ row }) => row.original.gradeName,
  },
  {
    id: 'classroom',
    header: 'Kelas',
    meta: {
      align: 'center',
      mobileLabel: 'Kelas',
      mobileValue: (row: SubjectClassRow) => row.classroomCode,
    },
    cell: ({ row }) => row.original.classroomCode,
  },
  {
    id: 'students',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: SubjectClassRow) => row.studentCount,
    },
    cell: ({ row }) => row.original.studentCount,
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: SubjectClassRow) => number(row.average),
    },
    cell: ({ row }) => number(row.original.average),
  },
  {
    id: 'kktp',
    header: 'KKTP',
    meta: {
      align: 'center',
      mobileLabel: 'KKTP',
      mobileValue: (row: SubjectClassRow) => row.passingScore,
    },
    cell: ({ row }) => row.original.passingScore,
  },
  {
    id: 'incomplete',
    header: 'Belum Tuntas',
    meta: {
      align: 'center',
      mobileLabel: 'Belum Tuntas',
      mobileValue: (row: SubjectClassRow) => row.incomplete,
    },
    cell: ({ row }) =>
      row.original.incomplete > 0
        ? h(Badge, { variant: 'destructive' }, () => row.original.incomplete)
        : '0',
  },
]

const studentColumns: ColumnDef<StudentRow>[] = [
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
  center('nis', 'NIS', (row) => row.studentNis ?? '-'),
  center('daily', 'Harian', (row) => number(row.daily)),
  center('assignment', 'Tugas', (row) => number(row.assignment)),
  center('midterm', 'UTS', (row) => number(row.midterm)),
  center('final', 'UAS', (row) => number(row.final)),
  center('score', 'Nilai Akhir', (row) => number(row.score)),
  center('predicate', 'Predikat', (row) => row.predicate ?? '-'),
  {
    id: 'complete',
    header: 'Ketuntasan',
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
]

const emptyMessage = computed(() => {
  if (search.value.trim()) return 'Tidak ada data yang cocok dengan pencarian.'
  if (targetClassrooms.value.length === 0)
    return 'Tidak ada kelas untuk filter ini.'
  return 'Belum ada nilai untuk filter ini.'
})

async function load() {
  const targets = targetClassrooms.value
  if (targets.length === 0) {
    classes.value = []
    return
  }
  loading.value = true
  try {
    classes.value = await Promise.all(
      targets.map(async (classroom) => ({
        code: classroom.code,
        gradeName: classroom.gradeName ?? '-',
        data: (
          await finalScoreApi.getClassroom(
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

watch(targetClassrooms, () => void load())
watch(isDetail, () => {
  search.value = ''
})
watch(subjectOptions, (options) => {
  if (
    selectedSubjectId.value !== EVERY_SUBJECT &&
    !options.some((o) => o.value === selectedSubjectId.value)
  ) {
    selectedSubjectId.value = EVERY_SUBJECT
  }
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
            v-if="isDetail"
            label="Kembali ke daftar mapel"
            @click="goBack"
          />
          <CardTitle size="lg">{{ pageTitle }}</CardTitle>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          v-if="isDetail"
          mobile="cards"
          :columns="studentColumns"
          :data="studentRows"
          :is-loading="loading"
          :pinned-columns="{ left: ['no', 'name'] }"
          item-label="siswa"
          hide-pagination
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
          :columns="listColumns"
          :data="listRows"
          :is-loading="loading"
          item-label="mapel"
          :row-clickable="() => true"
          @row-click="openDetail"
        >
          <template #filters>
            <HomeroomFilters
              v-model:semester-id="selectedSemesterId"
              v-model:grade-id="selectedGradeId"
              v-model:classroom-id="selectedClassroomId"
              :semesters="semesters"
              :grade-options="gradeOptions"
              :classrooms="classroomOptions"
            />
            <FloatingLabelField
              label="Mapel"
              :for="`${filterId}-subject`"
              class="w-fit min-w-36"
              floating
            >
              <Select v-model="selectedSubjectId">
                <SelectTrigger
                  :id="`${filterId}-subject`"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="EVERY_SUBJECT">Semua</SelectItem>
                  <SelectItem
                    v-for="s in subjectOptions"
                    :key="s.value"
                    :value="s.value"
                  >
                    {{ s.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
          </template>
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari mapel atau kelas"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              label="Cari mapel atau kelas"
              class="w-full"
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
      <CardFooter plain />
    </Card>

    <HomeroomFilterDialog
      v-model:open="filterOpen"
      v-model:semester-id="selectedSemesterId"
      v-model:grade-id="selectedGradeId"
      v-model:classroom-id="selectedClassroomId"
      :semesters="semesters"
      :grade-options="gradeOptions"
      :classrooms="classroomOptions"
    />
  </div>
</template>
