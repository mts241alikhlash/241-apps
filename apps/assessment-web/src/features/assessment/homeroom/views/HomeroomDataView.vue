<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Printer } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { ActionCell, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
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
} from '../api/homeroomApi'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import HomeroomFilters from '../components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../components/HomeroomFilterDialog.vue'
import HomeroomStudentDialog from '../components/HomeroomStudentDialog.vue'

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
  'discipline',
  'neatness',
  'cleanliness',
] as const

const {
  semesters,
  gradeOptions,
  classroomOptions,
  targetClassrooms,
  singleClassroomId,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const classes = ref<ClassData[]>([])
const loading = ref(false)
const saving = ref(false)
const filterOpen = ref(false)
const editOpen = ref(false)
const editing = ref<StudentRow | null>(null)

const rows = computed<StudentRow[]>(() =>
  classes.value
    .flatMap(({ classroomId, code, data }) =>
      data.students.map((student) => ({
        ...student,
        classroomId,
        classroomCode: code,
      })),
    )
    .map((student, index) => ({ ...student, no: index + 1 })),
)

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
  ...(classes.value.length > 1
    ? [text('classroom', 'Kelas', (row) => row.classroomCode)]
    : []),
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
        onEdit: () => openEdit(row.original),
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
  targetClassrooms.value.length === 0
    ? 'Tidak ada kelas untuk filter ini.'
    : 'Belum ada siswa di kelas ini.',
)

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

function openEdit(row: StudentRow) {
  editing.value = row
  editOpen.value = true
}

async function save(student: HomeroomStudent) {
  const target = classes.value.find(
    (item) => item.classroomId === editing.value?.classroomId,
  )
  if (!target) return
  const {
    no: _no,
    classroomId: _classroomId,
    classroomCode: _classroomCode,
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
      item.enrollmentId === record.enrollmentId ? record : item,
    )
    editOpen.value = false
    toast.success('Data rapor disimpan.')
  } finally {
    saving.value = false
  }
}

function openPdf(blob: Blob) {
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

async function printClass() {
  const res = await raporFormatApi.downloadClassPdf(
    singleClassroomId.value,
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

watch(editOpen, (isOpen) => {
  if (!isOpen) editing.value = null
})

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
        <CardTitle size="lg">Data Rapor</CardTitle>
        <Button
          variant="outline"
          class="shrink-0"
          :disabled="!singleClassroomId || rows.length === 0"
          @click="printClass"
        >
          <Printer />
          Cetak Rapor Kelas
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
          item-label="siswa"
          hide-pagination
          :row-clickable="() => true"
          @row-click="openEdit"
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

    <HomeroomStudentDialog
      v-model:open="editOpen"
      :student="editing"
      :is-even-semester="isEvenSemester"
      :saving="saving"
      @save="save"
    />
  </div>
</template>
