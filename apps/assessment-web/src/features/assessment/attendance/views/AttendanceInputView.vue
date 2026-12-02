<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { useRoute, useRouter } from 'vue-router'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import {
  filterClassroomsByGrade,
  gradeIdOf,
  gradeLabelOf,
} from '@/features/lookup/classroom'
import type { Classroom } from '@/features/lookup/classroom'
import { studentApi } from '@/features/lookup/student'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import AttendanceInputTable from '../components/AttendanceInputTable.vue'
import { useAttendance } from '../composables/useAttendance'
import { toDateInputValue } from '@mts241alikhlash/web-shared/utils/utils'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
  DatePicker,
} from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { ChevronLeft, ChevronRight, Filter, Loader2, Save } from '@lucide/vue'
import { computed, h, onMounted, ref, watch } from 'vue'
import { summarizeAttendance } from '../constants/attendance-status'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'

interface GradeRow {
  id: string
  name: string
  classroomCount: number
}

interface ClassroomRow {
  id: string
  name: string
}

type DrillRow = GradeRow | ClassroomRow

const route = useRoute()
const router = useRouter()
const { can } = useRoleGuard()
const canRecordAttendance = computed(() => can('attendances.manage'))

const {
  loading,
  isSaving,
  classrooms,
  semesters,
  selectedClassroomId,
  selectedSemesterId,
  selectedDate,
  inputRows,
  fetchFilterOptions,
  loadAttendanceInput,
  bulkSaveAttendance,
} = useAttendance()

const filterOpen = ref(false)
const relatedLoading = ref(false)
const confirmOpen = ref(false)

const queryValue = (name: string): string | null => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}

const activeGradeId = computed(() => queryValue('grade'))
const activeClassroomId = computed(() =>
  activeGradeId.value ? queryValue('classroom') : null,
)

const level = computed<'grade' | 'classroom' | 'student'>(() => {
  if (activeClassroomId.value) return 'student'
  if (activeGradeId.value) return 'classroom'
  return 'grade'
})

const activeSemester = computed(
  () => semesters.value.find((s) => s.id === selectedSemesterId.value) ?? null,
)

const semesterClassrooms = computed(() =>
  classrooms.value.filter(
    (c) =>
      !activeSemester.value ||
      c.academicYearId === activeSemester.value.academicYearId,
  ),
)

const gradeRows = computed<GradeRow[]>(() => {
  const grouped = new Map<string, Set<string>>()
  for (const classroom of semesterClassrooms.value) {
    const id = gradeIdOf(classroom)
    const list = grouped.get(id) ?? new Set<string>()
    list.add(classroom.id)
    grouped.set(id, list)
  }
  return [...grouped.entries()]
    .map(([id, classroomIds]) => {
      const first = classroomIds.values().next().value
      const classroom = classrooms.value.find((c) => c.id === first)
      return {
        id,
        name: classroom ? gradeLabelOf(classroom) : '-',
        classroomCount: classroomIds.size,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const studentCounts = ref(new Map<string, number>())

async function loadStudentCounts() {
  if (level.value !== 'classroom' || !selectedSemesterId.value) {
    studentCounts.value = new Map()
    return
  }
  const pages = await Promise.all(
    classroomRows.value.map((row) =>
      studentApi
        .getStudents({
          classroomId: row.id,
          semesterId: selectedSemesterId.value ?? undefined,
          limit: PAGINATION.REFERENCE_LIMIT,
        })
        .catch(() => null),
    ),
  )
  const counts = new Map<string, number>()
  pages.forEach((page, index) => {
    const row = classroomRows.value[index]
    if (!row) return
    const total = page?.data?.meta?.total ?? page?.data?.data?.length
    if (total !== undefined) counts.set(row.id, total)
  })
  studentCounts.value = counts
}

const classroomRows = computed<ClassroomRow[]>(() =>
  filterClassroomsByGrade(
    semesterClassrooms.value,
    activeGradeId.value ?? '',
    '',
  )
    .map((classroom: Classroom) => ({
      id: classroom.id,
      name: classroom.code ?? classroom.name ?? '-',
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true })),
)

const gradeName = computed(() => {
  const row = gradeRows.value.find((item) => item.id === activeGradeId.value)
  return row?.name ?? '-'
})

const classroomName = computed(() => {
  const row = classroomRows.value.find(
    (item) => item.id === activeClassroomId.value,
  )
  return row?.name ?? '-'
})

const pageTitle = computed(() => {
  if (level.value === 'student') return `Kelas ${classroomName.value}`
  if (level.value === 'classroom') return `Tingkat ${gradeName.value}`
  return 'Input Kehadiran'
})

const backLabel = computed(() =>
  level.value === 'student'
    ? 'Kembali ke daftar kelas'
    : 'Kembali ke daftar tingkat',
)

const isFilterReady = computed(() =>
  Boolean(
    selectedClassroomId.value && selectedSemesterId.value && selectedDate.value,
  ),
)

const gradeEmptyMessage = computed(() =>
  selectedSemesterId.value
    ? 'Tidak ada kelas pada semester ini.'
    : 'Pilih tahun ajaran dan semester terlebih dahulu.',
)

const classroomEmptyMessage = 'Tidak ada kelas pada tingkat ini.'

const emptyMessage = computed(() => {
  if (relatedLoading.value) return 'Memuat data...'
  if (!selectedDate.value) return 'Pilih tanggal terlebih dahulu.'
  return 'Belum ada data siswa pada kelas ini.'
})

watch(activeClassroomId, (id) => {
  selectedClassroomId.value = id ?? ''
})

watch(activeClassroomId, (id) => {
  if (id && !selectedDate.value) selectedDate.value = toDateInputValue()
})

watch([selectedSemesterId, selectedClassroomId, selectedDate], () => {
  if (level.value === 'student' && isFilterReady.value) {
    void loadAttendanceInput()
  } else {
    inputRows.value = []
  }
})

const undecidedCount = computed(
  () => inputRows.value.filter((row) => row.needsDecision).length,
)

const attendanceSummary = computed(() => summarizeAttendance(inputRows.value))

function shiftDate(days: number) {
  const value = selectedDate.value || toDateInputValue()
  const date = new Date(`${value}T00:00:00`)
  date.setDate(date.getDate() + days)
  selectedDate.value = date.toLocaleDateString('en-CA')
}

watch([level, activeGradeId, selectedSemesterId], () => {
  void loadStudentCounts()
})

function handleSaveClick() {
  if (undecidedCount.value > 0) {
    confirmOpen.value = true
    return
  }
  void bulkSaveAttendance()
}

async function confirmSave() {
  confirmOpen.value = false
  await bulkSaveAttendance()
}

function pushDrill(query: Record<string, string>) {
  void router.push({ path: '/attendance/input', query })
}

function drillToGrade(id: string) {
  pushDrill({ grade: id })
}

function drillToClassroom(id: string) {
  if (!activeGradeId.value) return
  pushDrill({ grade: activeGradeId.value, classroom: id })
}

function goBack() {
  if (level.value === 'student') {
    drillToGrade(activeGradeId.value ?? '')
    return
  }
  pushDrill({})
}

const gradeColumns = computed<ColumnDef<GradeRow>[]>(() => [
  {
    accessorKey: 'name',
    header: 'Tingkat',
    meta: { sortKind: 'grade', align: 'left', strong: true },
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
    meta: { sortKind: 'grade', align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'studentCount',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Siswa',
      mobileValue: (row: ClassroomRow) =>
        studentCounts.value.has(row.id)
          ? `${studentCounts.value.get(row.id)} siswa`
          : '-',
    },
    cell: ({ row }) =>
      studentCounts.value.has(row.original.id)
        ? `${studentCounts.value.get(row.original.id)} siswa`
        : '-',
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

const columns = computed<ColumnDef<DrillRow>[]>(() =>
  level.value === 'classroom'
    ? classroomColumns.value
    : (gradeColumns.value as ColumnDef<DrillRow>[]),
)

const rows = computed<DrillRow[]>(() =>
  level.value === 'classroom' ? classroomRows.value : gradeRows.value,
)

function openRow(row: DrillRow) {
  if (level.value === 'grade') {
    drillToGrade(row.id)
    return
  }
  if (level.value === 'classroom') {
    drillToClassroom(row.id)
  }
}

useBreadcrumbs(() => [
  { title: 'Kehadiran', href: '#' },
  ...(level.value === 'grade'
    ? [{ title: 'Input Kehadiran', href: '/attendance/input' }]
    : [
        { title: 'Input Kehadiran', href: '/attendance/input' },
        ...(activeGradeId.value
          ? [{ title: `Tingkat ${gradeName.value}`, href: '#' }]
          : []),
        ...(activeClassroomId.value
          ? [{ title: `Kelas ${classroomName.value}`, href: '#' }]
          : []),
      ]),
])

onMounted(async () => {
  relatedLoading.value = true
  try {
    await fetchFilterOptions()
    const defaultSemester =
      semesters.value.find((s) => s.isActive) ?? semesters.value[0]
    if (defaultSemester && !selectedSemesterId.value) {
      selectedSemesterId.value = defaultSemester.id
    }
    selectedDate.value ||= toDateInputValue()
  } finally {
    relatedLoading.value = false
  }
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      v-if="!canRecordAttendance"
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle class="font-semibold">Input Kehadiran</CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto pt-2 px-4 pb-4"
      >
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Akses ditolak</EmptyTitle>
            <EmptyDescription>
              Anda tidak memiliki izin untuk menginput kehadiran.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
      <CardFooter plain />
    </Card>

    <template v-else>
      <Card
        v-if="level !== 'student'"
        gap="none"
        class="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <CardHeader standard>
          <div class="flex min-w-0 items-center gap-3">
            <BackButton
              v-if="level !== 'grade'"
              :label="backLabel"
              @click="goBack"
            />
            <CardTitle class="font-semibold">{{ pageTitle }}</CardTitle>
          </div>
        </CardHeader>

        <CardContent
          class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto pt-2 px-4 pb-4"
        >
          <DataTable
            mobile="cards"
            :columns="columns"
            :data="rows"
            :total-items="rows.length"
            :is-loading="relatedLoading"
            :item-label="level === 'classroom' ? 'kelas' : 'tingkat'"
            :row-clickable="() => true"
            hide-per-page
            hide-pagination
            @row-click="openRow"
          >
            <template
              v-if="level === 'grade'"
              #filters
            >
              <AcademicPeriodFilter
                v-model:semester-id="selectedSemesterId"
                :semesters="semesters"
              />
            </template>
            <template
              v-if="level === 'grade'"
              #mobile-filter
            >
              <Button
                variant="outline"
                class="shrink-0"
                @click="filterOpen = true"
              >
                <Filter class="size-4" />
                Filter
              </Button>
            </template>
            <template #empty>
              <DataTableEmpty
                :message="
                  level === 'classroom'
                    ? classroomEmptyMessage
                    : gradeEmptyMessage
                "
              />
            </template>
          </DataTable>
        </CardContent>

        <CardFooter plain />
      </Card>

      <Card
        v-else
        gap="none"
        class="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <CardHeader standard>
          <div class="flex min-w-0 items-center gap-3">
            <BackButton
              :label="backLabel"
              @click="goBack"
            />
            <CardTitle class="font-semibold">{{ pageTitle }}</CardTitle>
          </div>
        </CardHeader>

        <CardContent
          class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto pt-2 px-4 pb-4"
        >
          <AttendanceInputTable
            v-model:rows="inputRows"
            :loading="relatedLoading || loading"
            :empty-message="emptyMessage"
          >
            <template #filters>
              <div class="flex items-end gap-2">
                <FloatingLabelField
                  label="Tanggal"
                  floating
                  class="w-40"
                >
                  <DatePicker v-model="selectedDate" />
                </FloatingLabelField>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Hari sebelumnya"
                  @click="shiftDate(-1)"
                >
                  <ChevronLeft class="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Hari berikutnya"
                  @click="shiftDate(1)"
                >
                  <ChevronRight class="size-4" />
                </Button>
              </div>
            </template>
            <template #mobile-filter>
              <Button
                variant="outline"
                class="shrink-0"
                @click="filterOpen = true"
              >
                <Filter class="size-4" />
                Tanggal
              </Button>
            </template>
          </AttendanceInputTable>
        </CardContent>

        <CardFooter
          v-if="isFilterReady && inputRows.length > 0"
          class="justify-between"
        >
          <p
            v-if="undecidedCount > 0"
            class="text-control text-warning"
          >
            {{ undecidedCount }} siswa belum dipastikan kehadirannya
          </p>
          <span v-else />

          <Button
            :disabled="isSaving || loading || inputRows.length === 0"
            @click="handleSaveClick"
          >
            <Loader2
              v-if="isSaving"
              class="size-4 animate-spin"
            />
            <Save
              v-else
              class="size-4"
            />
            Simpan Kehadiran
          </Button>
        </CardFooter>
        <CardFooter
          v-else
          plain
        />
      </Card>
    </template>

    <Dialog v-model:open="filterOpen">
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>
            {{ level === 'grade' ? 'Filter Kehadiran' : 'Pilih Tanggal' }}
          </DialogTitle>
          <DialogDescription>
            {{
              level === 'grade'
                ? 'Pilih tahun ajaran dan semester untuk menampilkan tingkat.'
                : 'Pilih tanggal kehadiran yang akan diisi.'
            }}
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-if="level === 'grade'"
            v-model:semester-id="selectedSemesterId"
            :semesters="semesters"
            full-width
          />
          <template v-else>
            <FloatingLabelField
              label="Tanggal"
              floating
            >
              <DatePicker v-model="selectedDate" />
            </FloatingLabelField>
            <div class="flex items-center gap-2">
              <Button
                variant="outline"
                @click="shiftDate(-1)"
              >
                <ChevronLeft class="size-4" />
                Hari sebelumnya
              </Button>
              <Button
                variant="outline"
                @click="shiftDate(1)"
              >
                Hari berikutnya
                <ChevronRight class="size-4" />
              </Button>
            </div>
          </template>
        </DialogBody>
        <DialogFooter standard>
          <Button @click="filterOpen = false"> Tutup </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="confirmOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Simpan kehadiran?</AlertDialogTitle>
          <AlertDialogDescription>
            Hadir {{ attendanceSummary.present }}, terlambat
            {{ attendanceSummary.late }}, izin {{ attendanceSummary.excused }},
            sakit {{ attendanceSummary.sick }}, alpa
            {{ attendanceSummary.absent }}. {{ undecidedCount }} siswa belum
            dipastikan dan akan disimpan apa adanya.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction @click="confirmSave">Simpan</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
