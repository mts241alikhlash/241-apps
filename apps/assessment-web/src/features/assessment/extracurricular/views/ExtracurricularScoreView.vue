<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ColumnDef } from '@tanstack/vue-table'
import { Loader2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { BackButton, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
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
import { Input } from '@mts241alikhlash/ui/input'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { AcademicPeriodFilter, semesterApi } from '@/features/lookup/semester'
import type { Semester } from '@/features/lookup/semester'
import {
  extracurricularApi,
  type ExtracurricularScoreSummary,
  type ExtracurricularGrade,
  type ExtracurricularScore,
} from '../api/extracurricularApi'

const BASE = '/extracurricular/scores'
const NONE = 'none'
const GRADES: ExtracurricularGrade[] = ['A', 'B', 'C', 'D']

const route = useRoute()
const router = useRouter()

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const items = ref<ExtracurricularScoreSummary[]>([])
const members = ref<ExtracurricularScore[]>([])
const loading = ref(false)
const saving = ref(false)
const dirty = ref(false)
const confirmOpen = ref(false)

const selectedId = computed(() => {
  const raw = route.query.extracurricular
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value !== '' ? value : null
})
const selected = computed(
  () => items.value.find((i) => i.id === selectedId.value) ?? null,
)
const canManage = computed(() => selected.value?.canManage ?? false)

async function loadItems() {
  if (!semesterId.value) return
  loading.value = true
  try {
    items.value = (await extracurricularApi.list(semesterId.value)).data.data
  } finally {
    loading.value = false
  }
}

async function loadMembers() {
  dirty.value = false
  if (!selectedId.value || !semesterId.value) {
    members.value = []
    return
  }
  loading.value = true
  try {
    members.value = (
      await extracurricularApi.scores(selectedId.value, semesterId.value)
    ).data.data
  } finally {
    loading.value = false
  }
}

function update(
  row: ExtracurricularScore,
  patch: Partial<ExtracurricularScore>,
) {
  Object.assign(row, patch)
  dirty.value = true
}

const gradedCount = computed(
  () => members.value.filter((m) => m.grade !== null).length,
)

async function save() {
  confirmOpen.value = false
  if (!selectedId.value) return
  saving.value = true
  try {
    members.value = (
      await extracurricularApi.save(
        selectedId.value,
        members.value.map((m) => ({
          enrollmentId: m.enrollmentId,
          grade: m.grade,
          description: m.description,
        })),
        semesterId.value,
      )
    ).data.data
    dirty.value = false
    toast.success('Nilai ekstrakurikuler disimpan ke rapor.')
    await loadItems()
  } finally {
    saving.value = false
  }
}

const genderLetter = (row: ExtracurricularScore) =>
  row.studentGender === 'MALE'
    ? 'L'
    : row.studentGender === 'FEMALE'
      ? 'P'
      : '-'

const listColumns: ColumnDef<ExtracurricularScoreSummary>[] = [
  {
    id: 'name',
    header: 'Ekstrakurikuler',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'members',
    header: 'Jumlah Anggota',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Anggota',
      mobileValue: (row: ExtracurricularScoreSummary) =>
        `${row.memberCount} siswa`,
    },
    cell: ({ row }) => `${row.original.memberCount} siswa`,
  },
  {
    id: 'scored',
    header: 'Sudah Dinilai',
    meta: {
      align: 'center',
      mobileLabel: 'Sudah Dinilai',
      mobileValue: (row: ExtracurricularScoreSummary) =>
        `${row.scoredCount}/${row.memberCount}`,
    },
    cell: ({ row }) =>
      `${row.original.scoredCount}/${row.original.memberCount}`,
  },
]

const memberColumns = computed<ColumnDef<ExtracurricularScore>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 56,
    meta: { align: 'center' },
    cell: ({ row }) => row.index + 1,
  },
  {
    id: 'nis',
    header: 'NIS',
    meta: {
      align: 'center',
      mobileLabel: 'NIS',
      mobileValue: (row: ExtracurricularScore) => row.studentNis ?? '-',
    },
    cell: ({ row }) => row.original.studentNis ?? '-',
  },
  {
    id: 'nisn',
    header: 'NISN',
    meta: {
      align: 'center',
      mobileLabel: 'NISN',
      mobileValue: (row: ExtracurricularScore) => row.studentNisn ?? '-',
    },
    cell: ({ row }) => row.original.studentNisn ?? '-',
  },
  {
    id: 'name',
    header: 'Nama Siswa',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  {
    id: 'tingkat',
    header: 'Tingkat',
    meta: {
      sortKind: 'grade',
      align: 'center',
      mobileLabel: 'Tingkat',
      mobileValue: (row: ExtracurricularScore) => gradeText(row.gradeName),
    },
    cell: ({ row }) => gradeText(row.original.gradeName),
  },
  {
    id: 'classroom',
    header: 'Kelas',
    meta: {
      sortKind: 'grade',
      align: 'center',
      mobileLabel: 'Kelas',
      mobileValue: (row: ExtracurricularScore) => row.classroomCode ?? '-',
    },
    cell: ({ row }) => row.original.classroomCode ?? '-',
  },
  {
    id: 'gender',
    header: 'L/P',
    size: 56,
    meta: {
      align: 'center',
      mobileLabel: 'L/P',
      mobileValue: (row: ExtracurricularScore) => genderLetter(row),
    },
    cell: ({ row }) => genderLetter(row.original),
  },
  {
    id: 'grade',
    header: 'Predikat',
    size: 96,
    meta: { align: 'center', mobileLabel: 'Predikat' },
    cell: ({ row }) =>
      h(
        Select,
        {
          modelValue: row.original.grade ?? NONE,
          disabled: !canManage.value,
          'onUpdate:modelValue': (v: AcceptableValue) =>
            update(row.original, {
              grade: v === NONE ? null : (v as ExtracurricularGrade),
            }),
        },
        () => [
          h(
            SelectTrigger,
            {
              class: 'mx-auto w-14',
              'aria-label': `Predikat ${row.original.studentName ?? ''}`,
            },
            () => h(SelectValue),
          ),
          h(SelectContent, null, () => [
            h(SelectItem, { value: NONE }, () => '-'),
            ...GRADES.map((g) => h(SelectItem, { value: g }, () => g)),
          ]),
        ],
      ),
  },
  {
    id: 'description',
    header: 'Deskripsi',
    size: 320,
    meta: { align: 'left', mobileLabel: 'Deskripsi' },
    cell: ({ row }) =>
      h(Input, {
        modelValue: row.original.description ?? '',
        maxlength: 500,
        disabled: !canManage.value,
        'aria-label': `Deskripsi ${row.original.studentName ?? ''}`,
        'data-row-click-ignore': '',
        'onUpdate:modelValue': (v: string | number) =>
          update(row.original, { description: String(v) || null }),
      }),
  },
])

function openItem(item: ExtracurricularScoreSummary) {
  void router.push({ path: BASE, query: { extracurricular: item.id } })
}

function goBack() {
  void router.push({ path: BASE })
}

useBreadcrumbs(() => [
  { title: 'Ekstrakurikuler', href: '#' },
  { title: 'Nilai Ekstrakurikuler', href: BASE },
  ...(selected.value ? [{ title: selected.value.name, href: '#' }] : []),
])

watch(semesterId, async () => {
  await loadItems()
  await loadMembers()
})
watch(selectedId, () => void loadMembers())

onMounted(async () => {
  const res = await semesterApi.getSemesters({
    limit: PAGINATION.REFERENCE_LIMIT,
  })
  semesters.value = res.data?.data ?? []
  const active = semesters.value.find((s) => s.isActive) ?? semesters.value[0]
  if (active) semesterId.value = active.id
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
            v-if="selectedId"
            label="Kembali ke daftar ekstrakurikuler"
            @click="goBack"
          />
          <CardTitle size="lg">
            {{ selected?.name ?? 'Nilai Ekstrakurikuler' }}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          v-if="selectedId"
          mobile="cards"
          :columns="memberColumns"
          :data="members"
          :is-loading="loading"
          item-label="anggota"
          hide-pagination
        >
          <template #empty>
            <DataTableEmpty
              message="Belum ada anggota. Anggota diatur di aplikasi Akademik."
            />
          </template>
        </DataTable>

        <DataTable
          v-else
          mobile="cards"
          :columns="listColumns"
          :data="items"
          :is-loading="loading"
          item-label="ekstrakurikuler"
          hide-pagination
          :row-clickable="() => true"
          @row-click="openItem"
        >
          <template #filters>
            <AcademicPeriodFilter
              v-model:semester-id="semesterId"
              :semesters="semesters"
            />
          </template>
          <template #empty>
            <DataTableEmpty
              message="Belum ada ekstrakurikuler. Ekstrakurikuler diatur di aplikasi Akademik."
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter
        v-if="selectedId && canManage"
        class="justify-end"
      >
        <Button
          :disabled="!dirty || saving"
          @click="confirmOpen = true"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          Simpan
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>

    <Dialog v-model:open="confirmOpen">
      <DialogContent>
        <DialogHeader standard>
          <DialogTitle>Konfirmasi Simpan Nilai</DialogTitle>
          <DialogDescription>
            Nilai disimpan dan masuk ke data rapor.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <dl class="grid grid-cols-2 gap-3">
            <div class="flex flex-col gap-0.5">
              <dt class="text-muted-foreground">Sudah dinilai</dt>
              <dd class="font-medium">{{ gradedCount }} siswa</dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-muted-foreground">Belum dinilai</dt>
              <dd class="font-medium">
                {{ members.length - gradedCount }} siswa
              </dd>
            </div>
          </dl>
        </DialogBody>
        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            variant="outline"
            @click="confirmOpen = false"
          >
            Batal
          </Button>
          <Button @click="save">Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
