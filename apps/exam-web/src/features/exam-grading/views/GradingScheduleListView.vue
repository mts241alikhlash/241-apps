<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  gradeNumberOf,
  gradeOfClassroom,
} from '@/features/exam-shared/classroomName'
import { useRouteCategory } from '@/features/exam-shared/useRouteCategory'
import { canReadMakeup } from '@/features/exam-shared/makeupAccess'
import { usePackageSubjects } from '@/features/exam-shared/usePackageSubjects'
import {
  ActionCell,
  BackButton,
  DataTable,
  DataTableEmpty,
} from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@mts241alikhlash/ui/card'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import MakeupParticipantsDialog from '@/features/exam-schedule/components/MakeupParticipantsDialog.vue'
import type { GradingSchedule } from '../types'
import { buildGradingScheduleColumns } from '../components/gradingColumns'
import { gradingProgressColumn } from '../components/gradingProgressColumn'
import {
  gradingProgress,
  progressRank,
  withSortValues,
} from '../utils/sortRows'
import {
  useEventGradingSchedules,
  compareClassroom,
  useGradingSchedules,
  type GradingEventOption,
} from '../composables/useGradingLists'

interface SubjectNode {
  id: string
  subject: string
  startsAt: string
  endsAt: string
  classes: GradingSchedule[]
}

interface GradeNode {
  id: string
  grade: string
  startsAt: string
  endsAt: string
  classes: GradingSchedule[]
}

type Row = GradingEventOption | SubjectNode | GradeNode | GradingSchedule

const route = useRoute()
const router = useRouter()
const { hasPermission } = useAuthSession()
const participantsTarget = ref<GradingSchedule | null>(null)
const { category, sectionPrefix } = useRouteCategory()
const { subjectOf } = usePackageSubjects()
const subjectName = (schedule: GradingSchedule) =>
  subjectOf(schedule.packageId, schedule.title)

const semesterId = ref('')
const page = ref(1)
const pageSize = ref(25)

const isExam = computed(() => category.value !== 'NON_EXAM')
const paged = useGradingSchedules(page, pageSize, category, semesterId)
const byEvent = useEventGradingSchedules()
if (isExam.value) void byEvent.refresh()

const loading = computed(() =>
  isExam.value ? byEvent.loading.value : paged.loading.value,
)
const listError = computed(() =>
  isExam.value ? byEvent.listError.value : paged.listError.value,
)
const refresh = () => (isExam.value ? byEvent.refresh() : paged.refresh())

watch(semesterId, () => (page.value = 1), { flush: 'sync' })

const paramValue = (name: string): string | null => {
  const value = route.params[name]
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' && raw !== '' ? raw : null
}
const eventParam = computed(() => paramValue('eventId'))
const subjectParam = computed(() => paramValue('subjectId'))
const gradeParam = computed(() => paramValue('gradeId'))

const activeEvent = computed(
  () =>
    byEvent.events.value.find((item) => item.id === eventParam.value) ?? null,
)

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const subjectNodes = computed<SubjectNode[]>(() => {
  if (activeEvent.value === null) return []
  const groups = new Map<string, SubjectNode>()
  for (const schedule of byEvent.schedulesOf(activeEvent.value.id)) {
    const subject = subjectName(schedule)
    const key = `${schedule.startsAt}-${slug(subject)}`
    const node = groups.get(key) ?? {
      id: key,
      subject,
      startsAt: schedule.startsAt,
      endsAt: schedule.endsAt,
      classes: [],
    }
    if (schedule.endsAt > node.endsAt) node.endsAt = schedule.endsAt
    node.classes.push(schedule)
    groups.set(key, node)
  }
  return [...groups.values()].sort(
    (left, right) =>
      right.startsAt.localeCompare(left.startsAt) ||
      left.subject.localeCompare(right.subject, 'id'),
  )
})

const activeSubject = computed(
  () =>
    subjectNodes.value.find((item) => item.id === subjectParam.value) ?? null,
)

const gradeNodes = computed<GradeNode[]>(() => {
  const groups = new Map<string, GradeNode>()
  for (const schedule of activeSubject.value?.classes ?? []) {
    const key = String(gradeNumberOf(schedule.classroomName) ?? 0)
    const node = groups.get(key) ?? {
      id: key,
      grade: gradeOfClassroom(schedule.classroomName),
      startsAt: schedule.startsAt,
      endsAt: schedule.endsAt,
      classes: [],
    }
    node.classes.push(schedule)
    groups.set(key, node)
  }
  return [...groups.values()].sort((left, right) =>
    left.id.localeCompare(right.id, 'id', { numeric: true }),
  )
})

const activeGrade = computed(
  () => gradeNodes.value.find((item) => item.id === gradeParam.value) ?? null,
)

const level = computed<'period' | 'subject' | 'grade' | 'class' | 'flat'>(
  () => {
    if (!isExam.value) return 'flat'
    if (activeGrade.value) return 'class'
    if (activeSubject.value) return 'grade'
    if (activeEvent.value) return 'subject'
    return 'period'
  },
)

const sumOf = (rows: GradingSchedule[], key: 'sessions' | 'awaitingGrading') =>
  rows.reduce((total, row) => total + row[key], 0)

const progressOfRows = (rows: GradingSchedule[]) =>
  gradingProgress(sumOf(rows, 'sessions'), sumOf(rows, 'awaitingGrading'))

const periodKeys = {
  name: (row: GradingEventOption) => row.name,
  start: (row: GradingEventOption) => row.startsAt,
  end: (row: GradingEventOption) => row.endsAt,
  awaiting: (row: GradingEventOption) =>
    sumOf(byEvent.schedulesOf(row.id), 'awaitingGrading'),
  progress: (row: GradingEventOption) =>
    progressRank(progressOfRows(byEvent.schedulesOf(row.id))),
}

const subjectKeys = {
  subject: (row: SubjectNode) => row.subject,
  date: (row: SubjectNode) => row.startsAt.slice(0, 10),
  time: (row: SubjectNode) => row.startsAt,
  classes: (row: SubjectNode) => row.classes.length,
  sessions: (row: SubjectNode) => sumOf(row.classes, 'sessions'),
  awaiting: (row: SubjectNode) => sumOf(row.classes, 'awaitingGrading'),
  progress: (row: SubjectNode) => progressRank(progressOfRows(row.classes)),
}

const gradeKeys = {
  grade: (row: GradeNode) => row.id,
  classes: (row: GradeNode) => row.classes.length,
  sessions: (row: GradeNode) => sumOf(row.classes, 'sessions'),
  awaiting: (row: GradeNode) => sumOf(row.classes, 'awaitingGrading'),
  progress: (row: GradeNode) => progressRank(progressOfRows(row.classes)),
}

const classKeys = {
  type: (row: GradingSchedule) => row.type,
  title: (row: GradingSchedule) => subjectName(row),
  grade: (row: GradingSchedule) => row.classroomName ?? '',
  classroom: (row: GradingSchedule) => row.classroomName ?? '',
  date: (row: GradingSchedule) => row.startsAt.slice(0, 10),
  start: (row: GradingSchedule) => row.startsAt,
  end: (row: GradingSchedule) => row.endsAt,
  sessions: (row: GradingSchedule) => row.sessions,
  awaiting: (row: GradingSchedule) => row.awaitingGrading,
  graded: (row: GradingSchedule) => row.graded,
  progress: (row: GradingSchedule) => progressRank(progressOfRows([row])),
}

const levelRows = computed<Row[]>(() => {
  if (level.value === 'flat') return paged.schedules.value
  if (level.value === 'class') {
    const classes = [...(activeGrade.value?.classes ?? [])].sort(
      (left, right) =>
        compareClassroom(left.classroomName, right.classroomName),
    )
    return classes
  }
  if (level.value === 'grade') {
    return gradeNodes.value
  }
  if (level.value === 'subject') {
    return subjectNodes.value
  }
  const events = [...byEvent.events.value].sort((left, right) =>
    right.startsAt.localeCompare(left.startsAt),
  )
  return events
})

const totalItems = computed(() => paged.totalItems.value)

const dateText = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(iso))
const clock = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(new Date(iso))
    .replace('.', ':')

const baseHref = computed(() => `${sectionPrefix.value}/grading`)

function goTo(
  eventId: string | null,
  subjectId: string | null = null,
  gradeId: string | null = null,
) {
  if (eventId === null) {
    void router.push(baseHref.value)
    return
  }
  const subjectTail = subjectId === null ? '' : `/${subjectId}`
  const gradeTail = subjectId === null || gradeId === null ? '' : `/${gradeId}`
  void router.push(
    `${baseHref.value}/period/${eventId}${subjectTail}${gradeTail}`,
  )
}

function goBack() {
  if (level.value === 'class') goTo(eventParam.value, subjectParam.value)
  else if (level.value === 'grade') goTo(eventParam.value)
  else goTo(null)
}

const pageTitle = computed(() => {
  if (level.value === 'class') {
    return `${activeSubject.value?.subject ?? ''} · ${activeGrade.value?.grade ?? ''}`
  }
  if (level.value === 'grade') return activeSubject.value?.subject ?? ''
  if (level.value === 'subject') return activeEvent.value?.name ?? ''
  return isExam.value ? 'Penilaian Ujian' : 'Penilaian Non-ujian'
})

const backLabel = computed(() =>
  level.value === 'class'
    ? 'Kembali ke daftar tingkat'
    : level.value === 'grade'
      ? 'Kembali ke daftar mapel'
      : 'Kembali ke semua periode',
)

const itemLabel = computed(() =>
  level.value === 'class'
    ? 'kelas'
    : level.value === 'grade'
      ? 'tingkat'
      : level.value === 'subject'
        ? 'mapel'
        : level.value === 'period'
          ? 'periode'
          : 'ujian',
)

useBreadcrumbs(() => [
  { title: isExam.value ? 'Ujian' : 'Non-ujian', href: '#' },
  {
    title:
      pageTitle.value && level.value === 'period'
        ? pageTitle.value
        : isExam.value
          ? 'Penilaian Ujian'
          : 'Penilaian Non-ujian',
    href: baseHref.value,
  },
  ...(activeEvent.value ? [{ title: activeEvent.value.name, href: '#' }] : []),
  ...(activeSubject.value
    ? [{ title: activeSubject.value.subject, href: '#' }]
    : []),
  ...(activeGrade.value ? [{ title: activeGrade.value.grade, href: '#' }] : []),
])

function openGradingSchedule(schedule: GradingSchedule) {
  void router.push({
    path: `${baseHref.value}/${schedule.id}`,
    query: {
      judul: subjectName(schedule),
      ...(isExam.value && eventParam.value
        ? { periode: eventParam.value }
        : {}),
      ...(isExam.value && subjectParam.value
        ? { mapel: subjectParam.value }
        : {}),
      ...(isExam.value && gradeParam.value
        ? { tingkat: gradeParam.value }
        : {}),
    },
  })
}

function openGradingRow(row: Row) {
  if ('classes' in row && 'grade' in row) {
    goTo(eventParam.value, subjectParam.value, row.id)
    return
  }
  if ('classes' in row) {
    goTo(eventParam.value, row.id)
    return
  }
  if ('packageId' in row) {
    openGradingSchedule(row)
    return
  }
  goTo(row.id)
}

const withProgress = <T,>(
  columns: ColumnDef<T>[],
  progressOf: (row: T) => ReturnType<typeof gradingProgress>,
): ColumnDef<T>[] => {
  const at = columns.findIndex((column) => column.id === 'actions')
  const next = [...columns]
  next.splice(
    at === -1 ? next.length : at,
    0,
    gradingProgressColumn(progressOf),
  )
  return next
}

const classColumns = computed(() =>
  withProgress(
    buildGradingScheduleColumns({
      subjectName,
      canParticipants: canReadMakeup(hasPermission),
      onParticipants: (schedule) => {
        participantsTarget.value = schedule
      },
      onOpen: openGradingSchedule,
    }),
    (row) => progressOfRows([row]),
  ),
)

const periodColumns = computed<ColumnDef<GradingEventOption>[]>(() => [
  {
    id: 'name',
    header: 'Periode Ujian',
    meta: {
      mobile: 'title',
      mobileValue: (row: GradingEventOption) => row.name,
    },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'start',
    header: 'Tanggal Mulai',
    meta: {
      align: 'center',
      mobileValue: (row: GradingEventOption) => dateText(row.startsAt),
      sortValue: (row: GradingEventOption) => row.startsAt,
    },
    cell: ({ row }) => dateText(row.original.startsAt),
  },
  {
    id: 'end',
    header: 'Tanggal Selesai',
    meta: {
      align: 'center',
      mobileValue: (row: GradingEventOption) => dateText(row.endsAt),
      sortValue: (row: GradingEventOption) => row.endsAt,
    },
    cell: ({ row }) => dateText(row.original.endsAt),
  },
  {
    id: 'awaiting',
    header: 'Perlu Dinilai',
    meta: {
      align: 'center',
      mobileValue: (row: GradingEventOption) =>
        sumOf(byEvent.schedulesOf(row.id), 'awaitingGrading'),
    },
    cell: ({ row }) =>
      String(sumOf(byEvent.schedulesOf(row.original.id), 'awaitingGrading')),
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
        onView: () => goTo(row.original.id),
      }),
  },
])

const subjectColumns = computed<ColumnDef<SubjectNode>[]>(() => [
  {
    id: 'subject',
    header: 'Mata Pelajaran',
    meta: { mobile: 'title', mobileValue: (row: SubjectNode) => row.subject },
    cell: ({ row }) => row.original.subject,
  },
  {
    id: 'date',
    header: 'Tanggal',
    meta: {
      align: 'center',
      mobileValue: (row: SubjectNode) => dateText(row.startsAt),
      sortValue: (row: SubjectNode) => row.startsAt,
    },
    cell: ({ row }) => dateText(row.original.startsAt),
  },
  {
    id: 'time',
    header: 'Waktu',
    meta: {
      align: 'center',
      mobileValue: (row: SubjectNode) =>
        `${clock(row.startsAt)} - ${clock(row.endsAt)}`,
    },
    cell: ({ row }) =>
      `${clock(row.original.startsAt)} - ${clock(row.original.endsAt)}`,
  },
  {
    id: 'classes',
    header: 'Jumlah Kelas',
    meta: {
      align: 'center',
      mobileValue: (row: SubjectNode) => row.classes.length,
    },
    cell: ({ row }) => String(row.original.classes.length),
  },
  {
    id: 'sessions',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileValue: (row: SubjectNode) => sumOf(row.classes, 'sessions'),
    },
    cell: ({ row }) => String(sumOf(row.original.classes, 'sessions')),
  },
  {
    id: 'awaiting',
    header: 'Perlu Dinilai',
    meta: {
      align: 'center',
      mobileValue: (row: SubjectNode) => sumOf(row.classes, 'awaitingGrading'),
    },
    cell: ({ row }) => String(sumOf(row.original.classes, 'awaitingGrading')),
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
        onView: () => goTo(eventParam.value, row.original.id),
      }),
  },
])

const gradeColumns = computed<ColumnDef<GradeNode>[]>(() => [
  {
    id: 'grade',
    header: 'Tingkat',
    meta: {
      sortKind: 'grade',
      mobile: 'title',
      mobileValue: (row: GradeNode) => row.grade,
    },
    cell: ({ row }) => row.original.grade,
  },
  {
    id: 'classes',
    header: 'Jumlah Kelas',
    meta: {
      align: 'center',
      mobileValue: (row: GradeNode) => row.classes.length,
    },
    cell: ({ row }) => String(row.original.classes.length),
  },
  {
    id: 'sessions',
    header: 'Jumlah Siswa',
    meta: {
      align: 'center',
      mobileValue: (row: GradeNode) => sumOf(row.classes, 'sessions'),
    },
    cell: ({ row }) => String(sumOf(row.original.classes, 'sessions')),
  },
  {
    id: 'awaiting',
    header: 'Perlu Dinilai',
    meta: {
      align: 'center',
      mobileValue: (row: GradeNode) => sumOf(row.classes, 'awaitingGrading'),
    },
    cell: ({ row }) => String(sumOf(row.original.classes, 'awaitingGrading')),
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
        onView: () =>
          goTo(eventParam.value, subjectParam.value, row.original.id),
      }),
  },
])

const columns = computed(() => {
  if (level.value === 'period') {
    return withSortValues(
      withProgress(periodColumns.value, (row) =>
        progressOfRows(byEvent.schedulesOf(row.id)),
      ),
      periodKeys,
    )
  }
  if (level.value === 'grade') {
    return withSortValues(
      withProgress(gradeColumns.value, (row) => progressOfRows(row.classes)),
      gradeKeys,
    )
  }
  if (level.value === 'subject') {
    return withSortValues(
      withProgress(subjectColumns.value, (row) => progressOfRows(row.classes)),
      subjectKeys,
    )
  }
  return withSortValues(classColumns.value, classKeys)
})

watch([eventParam, subjectParam], () => (page.value = 1))

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}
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
            v-if="level === 'subject' || level === 'class'"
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
          :columns="columns as ColumnDef<Row>[]"
          :data="levelRows"
          :page="page"
          :page-size="pageSize"
          :total-items="level === 'flat' ? totalItems : undefined"
          :pinned-columns="
            level === 'flat' ? undefined : { right: ['progress', 'actions'] }
          "
          :is-loading="loading"
          :item-label="itemLabel"
          @row-click="openGradingRow"
          @update:page="page = $event"
          @update:page-size="changePageSize"
        >
          <template #filters>
            <AcademicPeriodFilter
              v-if="!isExam"
              v-model:semester-id="semesterId"
            />
          </template>
          <template #empty>
            <DataTableEmpty
              message="Belum ada ujian yang dikerjakan siswa kelas Anda."
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <MakeupParticipantsDialog
      v-if="participantsTarget"
      :open="true"
      :schedule-id="participantsTarget.id"
      :type="participantsTarget.type"
      :title="`${subjectName(participantsTarget)} · ${participantsTarget.classroomName ?? '-'}`"
      @update:open="(value: boolean) => !value && (participantsTarget = null)"
    />
  </div>
</template>
