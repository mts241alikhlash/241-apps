<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Printer } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import { homeroomApi, type Legger } from '../api/homeroomApi'
import HomeroomFilters from '../components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../components/HomeroomFilterDialog.vue'

type LeggerStudent = Legger['students'][number]
type LeggerRow = LeggerStudent & { no: number; classroomCode: string }

const leggers = ref<{ code: string; legger: Legger }[]>([])
const loading = ref(false)
const filterOpen = ref(false)

const {
  semesters,
  gradeOptions,
  classroomOptions,
  targetClassrooms,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const subjects = computed(() => {
  const seen = new Map<string, Legger['subjects'][number]>()
  for (const { legger } of leggers.value) {
    for (const subject of legger.subjects) {
      if (!seen.has(subject.subjectId)) seen.set(subject.subjectId, subject)
    }
  }
  return [...seen.values()]
})

const rows = computed<LeggerRow[]>(() =>
  leggers.value
    .flatMap(({ code, legger }) =>
      legger.students.map((student) => ({ ...student, classroomCode: code })),
    )
    .map((student, index) => ({ ...student, no: index + 1 })),
)

const manyClassrooms = computed(() => leggers.value.length > 1)

const number = (
  id: string,
  header: string,
  read: (row: LeggerRow) => string | number,
): ColumnDef<LeggerRow> => ({
  id,
  header,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const columns = computed<ColumnDef<LeggerRow>[]>(() => [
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
  ...(manyClassrooms.value
    ? [number('classroom', 'Kelas', (row) => row.classroomCode)]
    : []),
  ...subjects.value.map((subject) =>
    number(
      `subject-${subject.subjectId}`,
      subject.name,
      (row) => row.scores[subject.subjectId] ?? '-',
    ),
  ),
  number('total', 'Jumlah', (row) => row.total),
  number('average', 'Rata-rata', (row) => row.average ?? '-'),
  number('rank', 'Peringkat', (row) => row.rank ?? '-'),
  number('sick', 'S', (row) => row.absence.sickDays),
  number('excused', 'I', (row) => row.absence.excusedDays),
  number('absent', 'A', (row) => row.absence.absentDays),
])

const emptyMessage = computed(() =>
  targetClassrooms.value.length === 0
    ? 'Tidak ada kelas untuk filter ini.'
    : 'Belum ada nilai untuk kelas ini.',
)

async function load() {
  const targets = targetClassrooms.value
  if (targets.length === 0) {
    leggers.value = []
    return
  }
  loading.value = true
  try {
    leggers.value = await Promise.all(
      targets.map(async (classroom) => ({
        code: classroom.code,
        legger: (
          await homeroomApi.getLegger(
            classroom.id,
            selectedSemesterId.value || undefined,
          )
        ).data.data,
      })),
    )
  } catch {
    leggers.value = []
  } finally {
    loading.value = false
  }
}

function print() {
  window.print()
}

watch(targetClassrooms, () => void load())

onMounted(() => void loadSemesters())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Legger Kelas</CardTitle>
        <Button
          variant="outline"
          class="shrink-0"
          :disabled="rows.length === 0"
          @click="print"
        >
          <Printer />
          Cetak
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="rows"
          :is-loading="loading"
          :pinned-columns="{ left: ['no', 'name'] }"
          item-label="siswa"
          hide-pagination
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
