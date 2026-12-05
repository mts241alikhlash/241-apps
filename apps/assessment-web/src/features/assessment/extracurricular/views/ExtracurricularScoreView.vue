<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Filter, Loader2, Save, Users } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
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
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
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
import ExtracurricularMembersDialog from '../components/ExtracurricularMembersDialog.vue'

const NONE = 'none'
const GRADES: { value: ExtracurricularGrade; label: string }[] = [
  { value: 'A', label: 'Sangat baik' },
  { value: 'B', label: 'Baik' },
  { value: 'C', label: 'Cukup' },
  { value: 'D', label: 'Perlu bimbingan' },
]

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const items = ref<ExtracurricularScoreSummary[]>([])
const members = ref<ExtracurricularScore[]>([])
const loading = ref(false)
const saving = ref(false)
const dirty = ref(false)
const confirmOpen = ref(false)
const filterOpen = ref(false)
const membersOpen = ref(false)

async function membersSaved() {
  await loadItems()
  await loadMembers()
}

const selectedId = ref('')
const selected = computed(
  () => items.value.find((i) => i.id === selectedId.value) ?? null,
)
const canManage = computed(() => selected.value?.canManage ?? false)

async function loadItems() {
  if (!semesterId.value) return
  loading.value = true
  try {
    items.value = (await extracurricularApi.list(semesterId.value)).data.data
    if (!items.value.some((i) => i.id === selectedId.value)) {
      selectedId.value = items.value.length === 1 ? items.value[0].id : ''
    }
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

const memberColumns = computed<ColumnDef<ExtracurricularScore>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 56,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) => row.index + 1,
  },
  {
    id: 'name',
    header: 'Nama Siswa',
    accessorFn: (row) => row.studentName ?? '',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  {
    id: 'nis',
    header: 'NIS',
    accessorFn: (row) => row.studentNis ?? '',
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
    accessorFn: (row) => row.studentNisn ?? '',
    meta: {
      align: 'center',
      mobileLabel: 'NISN',
      mobileValue: (row: ExtracurricularScore) => row.studentNisn ?? '-',
    },
    cell: ({ row }) => row.original.studentNisn ?? '-',
  },
  {
    id: 'gender',
    header: 'L/P',
    size: 56,
    accessorFn: (row) => genderLetter(row),
    meta: {
      align: 'center',
      mobileLabel: 'L/P',
      mobileValue: (row: ExtracurricularScore) => genderLetter(row),
    },
    cell: ({ row }) => genderLetter(row.original),
  },
  {
    id: 'tingkat',
    header: 'Tingkat',
    accessorFn: (row) => gradeText(row.gradeName),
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
    accessorFn: (row) => row.classroomCode ?? '',
    meta: {
      sortKind: 'grade',
      align: 'center',
      mobileLabel: 'Kelas',
      mobileValue: (row: ExtracurricularScore) => row.classroomCode ?? '-',
    },
    cell: ({ row }) => row.original.classroomCode ?? '-',
  },
  {
    id: 'grade',
    header: 'Nilai',
    size: 170,
    enableSorting: false,
    meta: { align: 'center', mobileLabel: 'Nilai' },
    cell: ({ row }) =>
      h(
        Select,
        {
          modelValue: row.original.grade ?? undefined,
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
              class: 'mx-auto w-40',
              'aria-label': `Nilai ${row.original.studentName ?? ''}`,
            },
            () => h(SelectValue, { placeholder: 'Pilih nilai' }),
          ),
          h(SelectContent, null, () => [
            h(SelectItem, { value: NONE }, () => 'Belum dinilai'),
            ...GRADES.map((g) =>
              h(SelectItem, { value: g.value }, () => g.label),
            ),
          ]),
        ],
      ),
  },
  {
    id: 'description',
    header: 'Deskripsi',
    size: 480,
    minSize: 360,
    enableSorting: false,
    meta: { align: 'left', mobileLabel: 'Deskripsi' },
    cell: ({ row }) =>
      h(Input, {
        modelValue: row.original.description ?? '',
        maxlength: 500,
        class: 'min-w-80',
        disabled: !canManage.value,
        'aria-label': `Deskripsi ${row.original.studentName ?? ''}`,
        'data-row-click-ignore': '',
        'onUpdate:modelValue': (v: string | number) =>
          update(row.original, { description: String(v) || null }),
      }),
  },
])

useBreadcrumbs(() => [
  { title: 'Ekstrakurikuler', href: '#' },
  { title: 'Nilai Ekstrakurikuler', href: '#' },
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
        <CardTitle size="lg">Nilai Ekstrakurikuler</CardTitle>
        <Button
          v-if="selected && canManage"
          variant="outline"
          class="shrink-0"
          :disabled="saving"
          @click="membersOpen = true"
        >
          <Users />
          Kelola Anggota
        </Button>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="memberColumns"
          :data="members"
          :is-loading="loading"
          item-label="anggota"
          hide-pagination
        >
          <template #filters>
            <AcademicPeriodFilter
              v-model:semester-id="semesterId"
              :semesters="semesters"
            />
            <FloatingLabelField
              label="Ekstrakurikuler"
              for="ekskul-select"
              class="w-fit min-w-56"
              floating
            >
              <Select v-model="selectedId">
                <SelectTrigger
                  id="ekskul-select"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih ekstrakurikuler" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="item in items"
                    :key="item.id"
                    :value="item.id"
                  >
                    {{ item.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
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
            <DataTableEmpty
              :message="
                !items.length
                  ? 'Belum ada ekstrakurikuler. Ekstrakurikuler diatur di aplikasi Akademik.'
                  : selectedId
                    ? canManage
                      ? 'Belum ada anggota. Tekan Kelola Anggota untuk menambahkan siswa.'
                      : 'Belum ada anggota.'
                    : 'Pilih ekstrakurikuler untuk menampilkan anggotanya.'
              "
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
          <Save v-else />
          Simpan
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>

    <Dialog v-model:open="filterOpen">
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>Filter</DialogTitle>
          <DialogDescription>
            Pilih tahun ajaran, semester, dan ekstrakurikuler.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="semesterId"
            :semesters="semesters"
            full-width
          />
          <FloatingLabelField
            label="Ekstrakurikuler"
            for="ekskul-select-mobile"
            class="w-full"
            floating
          >
            <Select v-model="selectedId">
              <SelectTrigger
                id="ekskul-select-mobile"
                class="w-full"
              >
                <SelectValue placeholder="Pilih ekstrakurikuler" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="item in items"
                  :key="item.id"
                  :value="item.id"
                >
                  {{ item.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>
        </DialogBody>
        <DialogFooter
          standard
          class="justify-end"
        >
          <Button @click="filterOpen = false">Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ExtracurricularMembersDialog
      v-model:open="membersOpen"
      :item="selected"
      :semester-id="semesterId"
      @saved="membersSaved"
    />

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
