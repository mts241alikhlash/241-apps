<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Printer } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import { homeroomApi, type Legger } from '../api/homeroomApi'
import HomeroomFilters from '../components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../components/HomeroomFilterDialog.vue'

type LeggerStudent = Legger['students'][number]
type LeggerRow = LeggerStudent & { no: number }

const legger = ref<Legger | null>(null)
const loading = ref(false)
const filterOpen = ref(false)
const printing = ref(false)

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)

const subjects = computed(() => legger.value?.subjects ?? [])

const rows = computed<LeggerRow[]>(() =>
  (legger.value?.students ?? []).map((student, index) => ({
    ...student,
    no: index + 1,
  })),
)

const decimal = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value)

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
    accessorFn: (row) => row.studentName ?? '',
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  ...subjects.value.map((subject) =>
    number(`subject-${subject.subjectId}`, subject.name, (row) =>
      decimal(row.scores[subject.subjectId]),
    ),
  ),
  number('total', 'Jumlah', (row) => decimal(row.total)),
  number('average', 'Rata-rata', (row) => decimal(row.average)),
  number('rank', 'Peringkat', (row) => row.rank ?? '-'),
  number('sick', 'S', (row) => row.absence.sickDays),
  number('excused', 'I', (row) => row.absence.excusedDays),
  number('absent', 'A', (row) => row.absence.absentDays),
])

const emptyMessage = computed(() => {
  if (classroomOptions.value.length === 0) {
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  }
  if (!classroomId.value) return 'Pilih tingkat dan kelas terlebih dahulu.'
  return 'Belum ada nilai untuk kelas ini.'
})

async function load() {
  if (!classroomId.value) {
    legger.value = null
    return
  }
  loading.value = true
  try {
    legger.value = (
      await homeroomApi.getLegger(
        classroomId.value,
        selectedSemesterId.value || undefined,
      )
    ).data.data
  } catch {
    legger.value = null
  } finally {
    loading.value = false
  }
}

async function print() {
  if (!classroomId.value) return
  printing.value = true
  try {
    const res = await homeroomApi.downloadLeggerPdf(
      classroomId.value,
      selectedSemesterId.value || undefined,
    )
    window.open(URL.createObjectURL(res.data), '_blank', 'noopener')
  } catch {
    toast.error('Gagal mencetak legger.')
  } finally {
    printing.value = false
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

watch([classroomId, selectedSemesterId], () => void load())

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
          class="shrink-0"
          :disabled="rows.length === 0 || printing"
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
          filter-column="name"
          filter-placeholder="Cari nama siswa"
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
      without-all
    />
  </div>
</template>
