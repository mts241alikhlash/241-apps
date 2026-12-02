<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, ListChecks, Loader2, Plus, Save } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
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
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { EVERY_CLASSROOM } from '@/features/lookup/teaching-assignment'
import CocurricularActivityDialog from '../components/CocurricularActivityDialog.vue'
import HomeroomFilters from '@/features/assessment/homeroom/components/HomeroomFilters.vue'
import HomeroomFilterDialog from '@/features/assessment/homeroom/components/HomeroomFilterDialog.vue'
import { useHomeroomClassroom } from '@/features/assessment/homeroom/composables/useHomeroomClassroom'
import {
  cocurricularApi,
  type CocurricularActivity,
  type CocurricularDetail,
  type CocurricularDimension,
  type CocurricularLevel,
  type CocurricularStudent,
} from '../api/cocurricularApi'

const BASE = '/cocurricular'
const NONE = 'none'
const LEVELS: { value: CocurricularLevel; label: string }[] = [
  { value: 'SB', label: 'Sangat Baik' },
  { value: 'B', label: 'Baik' },
  { value: 'C', label: 'Cukup' },
  { value: 'K', label: 'Perlu Bimbingan' },
]

const route = useRoute()
const router = useRouter()

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId: semesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom(cocurricularApi.classrooms)

const filterOpen = ref(false)
const search = ref('')
const detail = ref<CocurricularDetail | null>(null)
const dimensions = ref<CocurricularDimension[]>([])
const draft = ref<Record<string, CocurricularLevel | null>>({})
const loading = ref(false)
const saving = ref(false)

const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)
const canManage = computed(() => detail.value?.canManage ?? false)
const activities = computed(() => detail.value?.activities ?? [])
const allStudents = computed(() => detail.value?.students ?? [])

const openActivityId = computed(() => {
  const raw = route.query.activity
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
})
const openActivity = computed(
  () => activities.value.find((a) => a.id === openActivityId.value) ?? null,
)
const dirty = computed(() => Object.keys(draft.value).length > 0)

function scoredCount(activity: CocurricularActivity) {
  return allStudents.value.filter((s) => s.levels[activity.id]).length
}

async function loadDetail() {
  draft.value = {}
  if (!classroomId.value || !semesterId.value) {
    detail.value = null
    return
  }
  loading.value = true
  try {
    detail.value = (
      await cocurricularApi.detail(classroomId.value, semesterId.value)
    ).data.data
  } finally {
    loading.value = false
  }
}

function levelOf(row: CocurricularStudent) {
  const edited = draft.value[row.enrollmentId]
  if (edited !== undefined) return edited
  return openActivityId.value
    ? (row.levels[openActivityId.value] ?? null)
    : null
}

function setLevel(row: CocurricularStudent, level: CocurricularLevel | null) {
  const stored = openActivityId.value
    ? (row.levels[openActivityId.value] ?? null)
    : null
  const next = { ...draft.value }
  if (stored === level) delete next[row.enrollmentId]
  else next[row.enrollmentId] = level
  draft.value = next
}

async function saveScores() {
  if (!openActivityId.value) return
  saving.value = true
  try {
    detail.value = (
      await cocurricularApi.saveScores(
        openActivityId.value,
        Object.entries(draft.value).map(([enrollmentId, level]) => ({
          enrollmentId,
          level,
        })),
      )
    ).data.data
    draft.value = {}
    toast.success('Nilai kokurikuler disimpan.')
  } finally {
    saving.value = false
  }
}

const formOpen = ref(false)
const editing = ref<CocurricularActivity | null>(null)

function openForm(activity?: CocurricularActivity) {
  editing.value = activity ?? null
  formOpen.value = true
}

async function saveForm(body: { dimension: string; description: string }) {
  if (!classroomId.value) return
  saving.value = true
  try {
    detail.value = (
      editing.value
        ? await cocurricularApi.updateActivity(editing.value.id, body)
        : await cocurricularApi.createActivity(
            classroomId.value,
            body,
            semesterId.value,
          )
    ).data.data
    formOpen.value = false
  } finally {
    saving.value = false
  }
}

function openScoring(activity: CocurricularActivity) {
  search.value = ''
  void router.push({ path: BASE, query: { activity: activity.id } })
}

function goBack() {
  search.value = ''
  void router.push({ path: BASE })
}

const activityColumns = computed<ColumnDef<CocurricularActivity>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 56,
    meta: { align: 'center' },
    cell: ({ row }) => row.index + 1,
  },
  {
    id: 'dimension',
    accessorFn: (row) => row.dimension,
    header: 'DPL/Panca Cinta',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.dimension,
  },
  {
    id: 'description',
    accessorFn: (row) => row.description,
    header: 'Deskripsi',
    meta: {
      align: 'left',
      mobileLabel: 'Deskripsi',
      mobileValue: (row: CocurricularActivity) => row.description,
    },
    cell: ({ row }) => row.original.description,
  },
  {
    id: 'scored',
    accessorFn: (row) => scoredCount(row),
    header: 'Nilai',
    meta: {
      align: 'center',
      mobileLabel: 'Nilai',
      mobileValue: (row: CocurricularActivity) =>
        `${scoredCount(row)}/${allStudents.value.length}`,
    },
    cell: ({ row }) =>
      `${scoredCount(row.original)}/${allStudents.value.length}`,
  },
  {
    id: 'actions',
    header: 'Aksi',
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        editLabel: 'Ubah',
        hideEdit: !row.original.canEdit,
        hideDelete: !row.original.canEdit,
        deleteTitle: `Hapus ${row.original.dimension}?`,
        deleteDescription:
          'Kegiatan dan nilai semua siswanya akan dihapus dari rapor.',
        items: [
          {
            label: canManage.value ? 'Penilaian' : 'Lihat Nilai',
            icon: ListChecks,
            onClick: () => openScoring(row.original),
          },
        ],
        onEdit: () => openForm(row.original),
        onDelete: async ({
          closeAlert,
          setLoading,
        }: {
          closeAlert: () => void
          setLoading: (state: boolean) => void
        }) => {
          setLoading(true)
          try {
            detail.value = (
              await cocurricularApi.deleteActivity(row.original.id)
            ).data.data
            toast.success('Kegiatan dihapus.')
            closeAlert()
          } finally {
            setLoading(false)
          }
        },
      }),
  },
])

const genderLetter = (row: CocurricularStudent) =>
  row.studentGender === 'MALE'
    ? 'L'
    : row.studentGender === 'FEMALE'
      ? 'P'
      : '-'

const studentColumns = computed<ColumnDef<CocurricularStudent>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 56,
    meta: { align: 'center' },
    cell: ({ row }) => row.index + 1,
  },
  {
    id: 'name',
    accessorFn: (row) => row.studentName ?? '',
    header: 'Nama Siswa',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  {
    id: 'nis',
    accessorFn: (row) => row.studentNis ?? '',
    header: 'NIS',
    meta: {
      align: 'center',
      mobileLabel: 'NIS',
      mobileValue: (row: CocurricularStudent) => row.studentNis ?? '-',
    },
    cell: ({ row }) => row.original.studentNis ?? '-',
  },
  {
    id: 'nisn',
    accessorFn: (row) => row.studentNisn ?? '',
    header: 'NISN',
    meta: {
      align: 'center',
      mobileLabel: 'NISN',
      mobileValue: (row: CocurricularStudent) => row.studentNisn ?? '-',
    },
    cell: ({ row }) => row.original.studentNisn ?? '-',
  },
  {
    id: 'gender',
    accessorFn: (row) => genderLetter(row),
    header: 'L/P',
    size: 56,
    meta: {
      align: 'center',
      mobileLabel: 'L/P',
      mobileValue: (row: CocurricularStudent) => genderLetter(row),
    },
    cell: ({ row }) => genderLetter(row.original),
  },
  {
    id: 'level',
    accessorFn: (row) =>
      LEVELS.findIndex(
        (l) =>
          l.value ===
          (openActivityId.value ? row.levels[openActivityId.value] : null),
      ),
    header: 'Nilai',
    size: 220,
    meta: { align: 'center', mobileLabel: 'Nilai' },
    cell: ({ row }) =>
      h(
        Select,
        {
          modelValue: levelOf(row.original) ?? undefined,
          disabled: !canManage.value,
          'onUpdate:modelValue': (v: AcceptableValue) =>
            setLevel(
              row.original,
              v === NONE ? null : (v as CocurricularLevel),
            ),
        },
        () => [
          h(
            SelectTrigger,
            {
              class: 'mx-auto w-44 justify-center gap-2',
              'aria-label': `Nilai ${row.original.studentName ?? ''}`,
            },
            () => h(SelectValue, { placeholder: 'Pilih nilai' }),
          ),
          h(SelectContent, null, () => [
            h(SelectItem, { value: NONE }, () => 'Belum dinilai'),
            ...LEVELS.map((l) =>
              h(SelectItem, { value: l.value }, () => l.label),
            ),
          ]),
        ],
      ),
  },
])

const selectedClassroom = computed(
  () => classroomOptions.value.find((c) => c.id === classroomId.value) ?? null,
)

const keyword = computed(() => search.value.trim().toLocaleLowerCase('id'))

const shownActivities = computed(() =>
  keyword.value
    ? activities.value.filter((a) =>
        `${a.dimension} ${a.description}`
          .toLocaleLowerCase('id')
          .includes(keyword.value),
      )
    : activities.value,
)

const shownStudents = computed(() =>
  keyword.value
    ? allStudents.value.filter((s) =>
        [s.studentName, s.studentNis, s.studentNisn].some((v) =>
          (v ?? '').toLocaleLowerCase('id').includes(keyword.value),
        ),
      )
    : allStudents.value,
)

const activityEmpty = computed(() => {
  if (!classroomId.value) return 'Pilih tingkat dan kelas terlebih dahulu.'
  if (keyword.value) return 'Tidak ada kegiatan yang cocok dengan pencarian.'
  return 'Belum ada kegiatan kokurikuler.'
})

useBreadcrumbs(() => [
  { title: 'Kokurikuler', href: BASE },
  ...(openActivity.value
    ? [
        ...(selectedClassroom.value
          ? [
              {
                title: `Tingkat ${gradeText(selectedClassroom.value.grade?.name)}`,
                href: BASE,
              },
              { title: `Kelas ${selectedClassroom.value.code}`, href: BASE },
            ]
          : []),
        { title: openActivity.value.dimension },
      ]
    : []),
])

watch([semesterId, classroomId], async () => {
  if (openActivityId.value) await router.replace({ path: BASE })
  await loadDetail()
})

onMounted(async () => {
  await loadSemesters()
  dimensions.value = (await cocurricularApi.dimensions()).data.data
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 flex-1 items-center gap-3">
          <BackButton
            v-if="openActivity"
            label="Kembali ke daftar kegiatan"
            @click="goBack"
          />
          <CardTitle size="lg">
            {{ openActivity ? openActivity.dimension : 'Kokurikuler' }}
          </CardTitle>
        </div>
        <Button
          v-if="!openActivity && classroomId && canManage"
          @click="openForm()"
        >
          <Plus />
          Tambah
        </Button>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          v-if="openActivity"
          mobile="cards"
          :columns="studentColumns"
          :data="shownStudents"
          :is-loading="loading"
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
            <DataTableEmpty
              :message="
                keyword
                  ? 'Tidak ada siswa yang cocok dengan pencarian.'
                  : 'Belum ada siswa di kelas ini.'
              "
            />
          </template>
        </DataTable>

        <DataTable
          v-else
          mobile="cards"
          :columns="activityColumns"
          :data="shownActivities"
          :is-loading="loading"
          item-label="kegiatan"
          hide-pagination
          :row-clickable="() => true"
          @row-click="openScoring"
        >
          <template #filters>
            <HomeroomFilters
              v-model:semester-id="semesterId"
              v-model:grade-id="selectedGradeId"
              v-model:classroom-id="selectedClassroomId"
              :semesters="semesters"
              :grade-options="gradeOptions"
              :classrooms="classroomOptions"
              without-all
            />
          </template>
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari kegiatan"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              label="Cari kegiatan"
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
            <DataTableEmpty :message="activityEmpty" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter
        v-if="openActivity && canManage"
        class="justify-end"
      >
        <Button
          :disabled="!dirty || saving"
          @click="saveScores"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          <Save v-else />
          Simpan
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>

    <HomeroomFilterDialog
      v-model:open="filterOpen"
      v-model:semester-id="semesterId"
      v-model:grade-id="selectedGradeId"
      v-model:classroom-id="selectedClassroomId"
      :semesters="semesters"
      :grade-options="gradeOptions"
      :classrooms="classroomOptions"
      without-all
    />

    <CocurricularActivityDialog
      v-model:open="formOpen"
      :activity="editing"
      :dimensions="dimensions"
      :saving="saving"
      @submit="saveForm"
    />
  </div>
</template>
