<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Printer } from '@lucide/vue'
import { ActionCell, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { Button } from '@mts241alikhlash/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@mts241alikhlash/ui/dropdown-menu'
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
import {
  homeroomApi,
  type HomeroomData,
  type HomeroomStudent,
} from '../../homeroom/api/homeroomApi'
import { useHomeroomClassroom } from '../../homeroom/composables/useHomeroomClassroom'
import HomeroomFilters from '../../homeroom/components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../../homeroom/components/HomeroomFilterDialog.vue'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'

interface StudentRow extends HomeroomStudent {
  no: number
}

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const classes = ref(new Map<string, HomeroomData>())
const loading = ref(false)
const filterOpen = ref(false)

const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)

const studentRows = computed<StudentRow[]>(() =>
  (classes.value.get(classroomId.value ?? '')?.students ?? []).map(
    (student, index) => ({ ...student, no: index + 1 }),
  ),
)

function openPdf(blob: Blob) {
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

type Part = 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul'

async function printClass(id: string, part: Part) {
  try {
    const res = await raporFormatApi.downloadClassPdf(
      id,
      selectedSemesterId.value || undefined,
      part,
    )
    openPdf(res.data)
  } catch (error: unknown) {
    notifyError(error, 'Gagal mencetak rapor kelas.')
  }
}

async function printStudent(enrollmentId: string, part: Part) {
  try {
    const res = await raporFormatApi.downloadStudentPdf(
      classroomId.value ?? '',
      enrollmentId,
      selectedSemesterId.value || undefined,
      part,
    )
    openPdf(res.data)
  } catch (error: unknown) {
    notifyError(error, 'Gagal mencetak rapor siswa.')
  }
}

const classPrintItems: { part: Part; label: string }[] = [
  { part: 'sampul', label: 'Sampul' },
  { part: 'identitas', label: 'Identitas' },
  { part: 'nilai', label: 'Nilai' },
  { part: 'rapor', label: 'Rapor' },
  { part: 'rekap', label: 'Rekap' },
]

const printActions = (items: { label: string; onClick: () => void }[]) =>
  h(ActionCell, {
    hideEdit: true,
    hideDelete: true,
    items: items.map((item) => ({ ...item, icon: Printer })),
  })

const birthText = (student: StudentRow): string => {
  if (!student.birthPlace && !student.birthDate) return '-'
  const date = student.birthDate
    ? new Date(student.birthDate).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : ''
  return [student.birthPlace, date].filter(Boolean).join(', ')
}

const studentColumns: ColumnDef<StudentRow>[] = [
  { id: 'no', header: 'No', cell: ({ row }) => row.original.no },
  {
    id: 'name',
    header: 'Nama Lengkap',
    meta: { align: 'left', strong: true, mobile: 'title', sortable: true },
    accessorFn: (row) => row.studentName ?? '',
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  {
    id: 'nis',
    header: 'NIS',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => row.studentNis ?? '',
    cell: ({ row }) => row.original.studentNis ?? '-',
  },
  {
    id: 'nisn',
    header: 'NISN',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => row.studentNisn ?? '',
    cell: ({ row }) => row.original.studentNisn ?? '-',
  },
  {
    id: 'gender',
    header: 'L/P',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => row.gender ?? '',
    cell: ({ row }) =>
      row.original.gender === 'MALE'
        ? 'L'
        : row.original.gender === 'FEMALE'
          ? 'P'
          : '-',
  },
  {
    id: 'birth',
    header: 'Tempat, Tanggal Lahir',
    meta: { align: 'left' },
    accessorFn: (row) => row.birthDate ?? '',
    cell: ({ row }) => birthText(row.original),
  },
  {
    id: 'actions',
    header: 'Opsi',
    cell: ({ row }) =>
      printActions([
        {
          label: 'Cetak sampul',
          onClick: () => void printStudent(row.original.enrollmentId, 'sampul'),
        },
        {
          label: 'Cetak identitas',
          onClick: () =>
            void printStudent(row.original.enrollmentId, 'identitas'),
        },
        {
          label: 'Cetak nilai',
          onClick: () => void printStudent(row.original.enrollmentId, 'nilai'),
        },
        {
          label: 'Cetak rapor',
          onClick: () => void printStudent(row.original.enrollmentId, 'rapor'),
        },
        {
          label: 'Cetak rekap',
          onClick: () => void printStudent(row.original.enrollmentId, 'rekap'),
        },
      ]),
  },
]

const emptyMessage = computed(() => {
  if (classroomOptions.value.length === 0) {
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  }
  return classroomId.value
    ? 'Belum ada siswa di kelas ini.'
    : 'Pilih tingkat dan kelas terlebih dahulu.'
})

async function load() {
  const id = classroomId.value
  if (!id) {
    classes.value = new Map()
    return
  }
  loading.value = true
  try {
    const data = (
      await homeroomApi.getData(id, selectedSemesterId.value || undefined)
    ).data.data
    classes.value = new Map([[id, data]])
  } catch {
    classes.value = new Map()
  } finally {
    loading.value = false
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
        <CardTitle size="lg">Cetak Rapor</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              class="shrink-0"
              :disabled="!classroomId || studentRows.length === 0"
            >
              <Printer />
              Cetak
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              v-for="item in classPrintItems"
              :key="item.part"
              @click="printClass(classroomId ?? '', item.part)"
            >
              <Printer class="mr-2 size-4 text-muted-foreground" />
              {{ item.label }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="studentColumns"
          :data="studentRows"
          :is-loading="loading"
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
