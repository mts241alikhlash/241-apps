<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { useRoute, useRouter } from 'vue-router'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import { gradeIdOf, gradeLabelOf } from '@/features/lookup/classroom'
import {
  useAssessmentItem,
  type AssessmentType,
} from '@/features/assessment/assessment-item'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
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
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { computed, h, onMounted, ref, watch } from 'vue'
import { assessmentWeightApi } from '../api/assessmentWeightApi'
import { emptyWeightMap } from '../types'
import AssessmentWeightDialog from '../components/AssessmentWeightDialog.vue'
import {
  createAssessmentWeightColumns,
  type AssessmentWeightRow,
} from '../components/columns'

interface SubjectRow {
  id: string
  name: string
  gradeCount: number
  classroomCount: number
}

interface GradeRow {
  id: string
  name: string
  classroomCount: number
}

type DrillRow = SubjectRow | GradeRow | AssessmentWeightRow

const route = useRoute()
const router = useRouter()
const { can } = useRoleGuard()
const canUpdate = computed(() => can('assessment-items.update'))

const {
  classrooms,
  subjects,
  semesters,
  selectedSemesterId,
  assignments,
  fetchRelatedData,
} = useAssessmentItem()

const search = ref('')
const filterOpen = ref(false)
const weightsLoading = ref(false)
const page = ref(1)
const pageSize = ref(25)

const dialogOpen = ref(false)
const dialogAssignment = ref<AssessmentWeightRow | null>(null)

const weightsByAssignment = ref<Record<string, Record<AssessmentType, number>>>(
  {},
)

const queryValue = (name: string): string | null => {
  const raw = route.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
}

const activeSubjectId = computed(() => queryValue('subject'))
const activeGradeId = computed(() =>
  activeSubjectId.value ? queryValue('grade') : null,
)

const level = computed<'subject' | 'grade' | 'classroom'>(() => {
  if (activeGradeId.value) return 'classroom'
  if (activeSubjectId.value) return 'grade'
  return 'subject'
})

const subjectById = computed(
  () => new Map(subjects.value.map((s) => [s.id, s.name])),
)
const classroomObjectById = computed(
  () => new Map(classrooms.value.map((c) => [c.id, c])),
)
const classroomCodeById = computed(
  () => new Map(classrooms.value.map((c) => [c.id, c.code ?? c.name ?? '-'])),
)

const semesterModel = computed({
  get: () => selectedSemesterId.value ?? '',
  set: (value: string) => {
    selectedSemesterId.value = value || null
  },
})

const subjectName = computed(() =>
  activeSubjectId.value
    ? (subjectById.value.get(activeSubjectId.value) ?? 'Mata Pelajaran')
    : '',
)

const gradeName = computed(() => {
  if (!activeGradeId.value) return ''
  const first = classroomObjectById.value.get(
    subjectAssignments.value[0]?.classroomId ?? '',
  )
  const match = classrooms.value.find(
    (c) => gradeIdOf(c) === activeGradeId.value,
  )
  return gradeLabelOf(first ?? match)
})

const pageTitle = computed(() => {
  if (level.value === 'classroom') return `Tingkat ${gradeName.value}`
  if (level.value === 'grade') return subjectName.value
  return 'Bobot Penilaian'
})

const backLabel = computed(() =>
  level.value === 'classroom'
    ? 'Kembali ke daftar tingkat'
    : 'Kembali ke daftar mapel',
)

const subjectAssignments = computed(() =>
  activeSubjectId.value
    ? assignments.value.filter((a) => a.subjectId === activeSubjectId.value)
    : assignments.value,
)

const gradeAssignments = computed(() =>
  activeGradeId.value
    ? subjectAssignments.value.filter(
        (a) =>
          gradeIdOf(classroomObjectById.value.get(a.classroomId)) ===
          activeGradeId.value,
      )
    : subjectAssignments.value,
)

const subjectRows = computed<SubjectRow[]>(() => {
  const grouped = new Map<
    string,
    { gradeIds: Set<string>; classroomIds: Set<string> }
  >()
  for (const assignment of assignments.value) {
    const entry = grouped.get(assignment.subjectId) ?? {
      gradeIds: new Set<string>(),
      classroomIds: new Set<string>(),
    }
    entry.gradeIds.add(
      gradeIdOf(classroomObjectById.value.get(assignment.classroomId)),
    )
    entry.classroomIds.add(assignment.classroomId)
    grouped.set(assignment.subjectId, entry)
  }
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return [...grouped.entries()]
    .map(([id, entry]) => ({
      id,
      name: subjectById.value.get(id) ?? '-',
      gradeCount: entry.gradeIds.size,
      classroomCount: entry.classroomIds.size,
    }))
    .filter(
      (row) => !keyword || row.name.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const gradeRows = computed<GradeRow[]>(() => {
  const grouped = new Map<string, Set<string>>()
  for (const assignment of subjectAssignments.value) {
    const id = gradeIdOf(classroomObjectById.value.get(assignment.classroomId))
    const list = grouped.get(id) ?? new Set<string>()
    list.add(assignment.classroomId)
    grouped.set(id, list)
  }
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return [...grouped.entries()]
    .map(([id, classroomIds]) => {
      const first = classroomObjectById.value.get([...classroomIds][0] ?? '')
      return {
        id,
        name: first ? gradeLabelOf(first) : '-',
        classroomCount: classroomIds.size,
      }
    })
    .filter(
      (row) => !keyword || row.name.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
})

const weightRows = computed<AssessmentWeightRow[]>(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return gradeAssignments.value
    .map((assignment) => ({
      id: assignment.id,
      classroomId: assignment.classroomId,
      subjectId: assignment.subjectId,
      classroomCode: classroomCodeById.value.get(assignment.classroomId) ?? '-',
      subjectName: subjectById.value.get(assignment.subjectId) ?? '-',
      weights: weightsByAssignment.value[assignment.id] ?? null,
    }))
    .filter(
      (row) =>
        !keyword || row.classroomCode.toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) =>
      a.classroomCode.localeCompare(b.classroomCode, 'id', { numeric: true }),
    )
})

const levelRows = computed<DrillRow[]>(() => {
  if (level.value === 'classroom') return weightRows.value
  if (level.value === 'grade') return gradeRows.value
  return subjectRows.value
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return levelRows.value.slice(start, start + pageSize.value)
})

const currentItemLabel = computed(() => {
  if (level.value === 'classroom') return 'classroom'
  if (level.value === 'grade') return 'grade'
  return 'subject'
})

const searchLabel = computed(() => {
  if (level.value === 'classroom') return 'Cari kelas'
  if (level.value === 'grade') return 'Cari tingkat'
  return 'Cari mata pelajaran'
})

const emptyMessage = computed(() => {
  if (!selectedSemesterId.value) return 'Pilih tahun ajaran dan semester.'
  if (search.value.trim()) {
    return `Tidak ada ${currentItemLabel.value} yang cocok dengan pencarian.`
  }
  if (level.value === 'classroom') {
    return 'Belum ada kelas untuk tingkat ini.'
  }
  if (level.value === 'grade') {
    return 'Belum ada tingkat untuk mata pelajaran ini.'
  }
  return 'Tidak ada jadwal mengajar pada semester ini.'
})

function openWeightDialog(row: AssessmentWeightRow) {
  dialogAssignment.value = row
  dialogOpen.value = true
}

const subjectColumns = computed<ColumnDef<SubjectRow>[]>(() => [
  {
    accessorKey: 'name',
    header: 'Mata Pelajaran',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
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

const columns = computed<ColumnDef<DrillRow>[]>(() => {
  if (level.value === 'classroom') {
    return createAssessmentWeightColumns({
      canUpdate: canUpdate.value,
      onEdit: openWeightDialog,
      showSubject: false,
    }) as ColumnDef<DrillRow>[]
  }
  if (level.value === 'grade') {
    return gradeColumns.value as ColumnDef<DrillRow>[]
  }
  return subjectColumns.value as ColumnDef<DrillRow>[]
})

useBreadcrumbs(() => [
  { title: 'Rapor', href: '#' },
  { title: 'Bobot Penilaian', href: '/assessment/weights' },
  ...(activeSubjectId.value
    ? [
        {
          title: subjectName.value,
          href: `/assessment/weights?subject=${activeSubjectId.value}`,
        },
      ]
    : []),
  ...(activeGradeId.value
    ? [{ title: `Tingkat ${gradeName.value}`, href: '#' }]
    : []),
])

function pushDrill(query: Record<string, string>) {
  void router.push({ path: '/assessment/weights', query })
}

function drillToSubject(id: string) {
  pushDrill({ subject: id })
}

function drillToGrade(id: string) {
  if (!activeSubjectId.value) return
  pushDrill({ subject: activeSubjectId.value, grade: id })
}

function goBack() {
  if (level.value === 'classroom') {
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
  if (level.value === 'grade') {
    drillToGrade((row as GradeRow).id)
    return
  }
  if (canUpdate.value) openWeightDialog(row as AssessmentWeightRow)
}

async function loadWeightFor(assignmentId: string) {
  const res = await assessmentWeightApi.getWeights(assignmentId)
  const map = emptyWeightMap()
  for (const row of res.data?.data ?? []) {
    map[row.type] = Math.round(Number(row.weight) * 100) / 100
  }
  return map
}

async function ensureWeightsLoaded() {
  if (level.value !== 'classroom') return
  const missing = weightRows.value
    .map((row) => row.id)
    .filter((id) => !weightsByAssignment.value[id])
  if (missing.length === 0) return

  weightsLoading.value = true
  try {
    const entries = await Promise.all(
      missing.map(async (id) => {
        try {
          return [id, await loadWeightFor(id)] as const
        } catch {
          return [id, emptyWeightMap()] as const
        }
      }),
    )
    weightsByAssignment.value = {
      ...weightsByAssignment.value,
      ...Object.fromEntries(entries),
    }
  } finally {
    weightsLoading.value = false
  }
}

async function handleSaved(assignmentId: string) {
  try {
    const next = await loadWeightFor(assignmentId)
    weightsByAssignment.value = {
      ...weightsByAssignment.value,
      [assignmentId]: next,
    }
  } catch {
    const copy = { ...weightsByAssignment.value }
    delete copy[assignmentId]
    weightsByAssignment.value = copy
  }
}

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

watch([search, level, selectedSemesterId], () => {
  page.value = 1
})

watch(weightRows, () => void ensureWeightsLoaded())

watch(level, () => {
  search.value = ''
  void ensureWeightsLoaded()
})

onMounted(async () => {
  await fetchRelatedData()
  await ensureWeightsLoaded()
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
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="level === 'classroom' ? levelRows : pagedRows"
          :page="page"
          :page-size="pageSize"
          :total-items="levelRows.length"
          :hide-per-page="level === 'classroom'"
          :hide-pagination="level === 'classroom'"
          :is-loading="weightsLoading"
          :item-label="currentItemLabel"
          :row-clickable="() => true"
          @row-click="openRow"
          @update:page="page = $event"
          @update:page-size="changePageSize"
        >
          <template
            v-if="level === 'subject'"
            #filters
          >
            <AcademicPeriodFilter
              v-model:semester-id="semesterModel"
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
              :label="searchLabel"
            />
          </template>
          <template
            v-if="level === 'subject'"
            #mobile-toolbar
          >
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
          <DialogTitle>Filter Bobot Penilaian</DialogTitle>
          <DialogDescription>
            Pilih tahun ajaran dan semester untuk menampilkan bobot penilaian.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="semesterModel"
            :semesters="semesters"
            full-width
          />
        </DialogBody>
        <DialogFooter standard>
          <Button @click="filterOpen = false"> Tutup </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AssessmentWeightDialog
      v-model:open="dialogOpen"
      :teaching-assignment-id="dialogAssignment?.id ?? null"
      :subject-name="dialogAssignment?.subjectName"
      :classroom-code="dialogAssignment?.classroomCode"
      @saved="handleSaved"
    />
  </div>
</template>
