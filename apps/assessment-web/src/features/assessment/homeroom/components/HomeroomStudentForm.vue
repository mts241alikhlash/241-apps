<script setup lang="ts">
import type { StudentBiodata } from '../../rapor-format/api/raporFormatApi'
import { computed, h, ref, useId, watch } from 'vue'
import { ChevronDown, ChevronUp, Loader2, Save } from '@lucide/vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  DataTable,
  DataTableEmpty,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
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
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
import { TableCell, TableRow } from '@mts241alikhlash/ui/table'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { HomeroomStudent, PredicateLetter } from '../api/homeroomApi'

export interface StudentSubjectScore {
  subjectId: string
  name: string
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  group: string | null
}

interface ScoreRow {
  key: string
  no: string
  name: string
  isGroup: boolean
  isChild: boolean
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  children: ScoreRow[]
}

const props = defineProps<{
  student: HomeroomStudent
  students: HomeroomStudent[]
  scores: StudentSubjectScore[]
  summary: { total: number; average: number | null; rank: number | null }
  isEvenSemester: boolean
  saving: boolean
  studentNisn: string | null
  biodata: StudentBiodata | null
}>()

const emit = defineEmits<{
  save: [student: HomeroomStudent]
  select: [enrollmentId: string]
}>()

const NONE = 'none'
const PREDICATES: { value: PredicateLetter; label: string }[] = [
  { value: 'A', label: 'Sangat baik' },
  { value: 'B', label: 'Baik' },
  { value: 'C', label: 'Cukup' },
  { value: 'D', label: 'Perlu bimbingan' },
]
const PERSONALITY = [
  [
    'worshipConduct',
    'Ibadah',
    'Ketaatan menjalankan ibadah, seperti shalat, infak, dan pengajian',
  ],
  [
    'moralConduct',
    'Akhlak',
    'Kesantunan tutur kata, sikap, dan perilaku, termasuk kedisiplinan',
  ],
  [
    'diligence',
    'Kerajinan',
    'Ketekunan belajar, meliputi pengerjaan tugas, keaktifan, dan prestasi',
  ],
] as const
const ABSENCE = [
  ['sickDays', 'Sakit'],
  ['excusedDays', 'Izin'],
  ['absentDays', 'Tanpa keterangan'],
] as const

const id = useId()
const clone = (s: HomeroomStudent) =>
  JSON.parse(JSON.stringify(s)) as HomeroomStudent
const form = ref<HomeroomStudent>(clone(props.student))
const pendingId = ref<string | null>(null)

watch(
  () => props.student,
  (student) => {
    form.value = clone(student)
  },
)

const dirty = computed(
  () => JSON.stringify(form.value) !== JSON.stringify(props.student),
)

const MISSING = 'Belum diisi'
const filled = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === ''
    ? MISSING
    : String(value)
const dateText = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : MISSING

const detailGroups = computed(() => {
  const bio = props.biodata
  const birth = [
    bio?.birthPlace,
    bio?.birthDate ? dateText(bio.birthDate) : null,
  ]
    .filter(Boolean)
    .join(', ')
  return [
    {
      title: 'Identitas Peserta Didik',
      rows: [
        ['Nama', props.student.studentName ?? '-'],
        ['NIS', filled(props.student.studentNis)],
        ['NISN', filled(props.studentNisn)],
        ['Tempat, Tanggal Lahir', filled(birth)],
        ['Jenis Kelamin', filled(bio?.gender)],
        ['Agama', filled(bio?.religion)],
        ['Status dalam Keluarga', filled(bio?.familyStatus)],
        ['Anak ke', filled(bio?.childOrder)],
        ['Nomor Telepon/HP', filled(bio?.phone)],
        ['Sekolah Asal', filled(bio?.previousSchool)],
        ['Diterima di Kelas', filled(bio?.admittedGrade)],
        ['Diterima pada Tanggal', dateText(bio?.admittedAt)],
        ['Alamat', filled(bio?.address), 'wide'],
      ],
    },
    {
      title: 'Orang Tua dan Wali',
      rows: [
        ['Nama Ayah', filled(bio?.fatherName)],
        ['Nama Ibu', filled(bio?.motherName)],
        ['Nama Wali', filled(bio?.guardianName)],
        ['Pekerjaan Ayah', filled(bio?.fatherJob)],
        ['Pekerjaan Ibu', filled(bio?.motherJob)],
        ['Pekerjaan Wali', filled(bio?.guardianJob)],
        ['Alamat Orang Tua', filled(bio?.parentAddress), 'wide'],
        ['Alamat Wali', filled(bio?.guardianAddress), 'wide'],
      ],
    },
  ]
})

const extracurricularColumns: ColumnDef<
  HomeroomStudent['extracurriculars'][number]
>[] = [
  {
    id: 'name',
    header: 'Ekstrakurikuler',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'grade',
    header: 'Nilai',
    meta: { align: 'center' },
    cell: ({ row }) =>
      PREDICATES.find((p) => p.value === row.original.grade)?.label ?? '-',
  },
  {
    id: 'description',
    header: 'Deskripsi',
    meta: { align: 'left' },
    cell: ({ row }) => row.original.description ?? '-',
  },
]

const cocurricularColumns: ColumnDef<
  HomeroomStudent['cocurriculars'][number]
>[] = [
  {
    id: 'dimension',
    header: 'DPL/Panca Cinta',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.dimension,
  },
  {
    id: 'predicate',
    header: 'Nilai',
    meta: { align: 'center' },
    cell: ({ row }) =>
      row.original.predicate.charAt(0).toUpperCase() +
      row.original.predicate.slice(1),
  },
  {
    id: 'description',
    header: 'Deskripsi',
    meta: { align: 'left' },
    cell: ({ row }) => row.original.description,
  },
]

const achievementColumns: ColumnDef<
  NonNullable<HomeroomStudent['achievements']>[number]
>[] = [
  {
    id: 'name',
    header: 'Jenis Prestasi',
    meta: { align: 'left', strong: true },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'level',
    header: 'Tingkat',
    meta: { align: 'center' },
    cell: ({ row }) => row.original.level ?? '-',
  },
  {
    id: 'rank',
    header: 'Juara',
    meta: { align: 'center' },
    cell: ({ row }) => row.original.rank ?? '-',
  },
  {
    id: 'field',
    header: 'Bidang',
    meta: { align: 'center' },
    cell: ({ row }) => row.original.field ?? '-',
  },
]

function go(enrollmentId: string | null) {
  if (!enrollmentId) return
  if (dirty.value) pendingId.value = enrollmentId
  else emit('select', enrollmentId)
}

defineExpose({ go })

function discard() {
  const target = pendingId.value
  pendingId.value = null
  if (target) emit('select', target)
}

const textField = (field: 'promotionTarget' | 'homeroomNote') =>
  computed({
    get: () => form.value[field] ?? '',
    set: (value: string | number) => {
      form.value[field] = String(value) || null
    },
  })
const promotionTarget = textField('promotionTarget')
const homeroomNote = textField('homeroomNote')

const fromSelect = <T extends string>(value: AcceptableValue): T | null =>
  value === NONE ? null : (value as T)

const scoreRows = computed<ScoreRow[]>(() => {
  const rows: ScoreRow[] = []
  const groups = new Map<string, ScoreRow>()
  for (const s of props.scores) {
    const leaf: ScoreRow = {
      key: s.subjectId,
      no: '',
      name: s.name,
      isGroup: false,
      isChild: false,
      score: s.score,
      predicate: s.predicate,
      isComplete: s.isComplete,
      children: [],
    }
    if (!s.group) {
      leaf.no = String(rows.length + 1)
      rows.push(leaf)
      continue
    }
    let parent = groups.get(s.group)
    if (!parent) {
      parent = {
        key: `group:${s.group}`,
        no: String(rows.length + 1),
        name: s.group,
        isGroup: true,
        isChild: false,
        score: null,
        predicate: null,
        isComplete: null,
        children: [],
      }
      groups.set(s.group, parent)
      rows.push(parent)
    }
    leaf.no = String(parent.children.length + 1)
    leaf.isChild = true
    parent.children.push(leaf)
  }
  return rows
})

const visibleRows = computed<ScoreRow[]>(() =>
  scoreRows.value.flatMap((row) => [
    row,
    ...(isExpanded(row) ? row.children : []),
  ]),
)

const collapsed = ref(new Set<string>())
const isExpanded = (row: ScoreRow) =>
  row.isGroup && !collapsed.value.has(row.key)
function toggleGroup(row: ScoreRow) {
  if (!row.isGroup) return
  const next = new Set(collapsed.value)
  if (next.has(row.key)) next.delete(row.key)
  else next.add(row.key)
  collapsed.value = next
}

const completeText = (value: boolean | null) =>
  value === null ? '-' : value ? 'Tuntas' : 'Belum'

const scoreCell = (
  id: string,
  header: string,
  read: (row: ScoreRow) => string,
): ColumnDef<ScoreRow> => ({
  id,
  header,
  enableSorting: false,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => (row.original.isGroup ? '' : read(row.original)),
})

const scoreColumns: ColumnDef<ScoreRow>[] = [
  {
    id: 'expand',
    header: '',
    enableSorting: false,
    size: 40,
    meta: { align: 'center', mobile: 'hide', fixed: true },
    cell: ({ row }) =>
      row.original.isGroup
        ? h(
            Button,
            {
              variant: 'ghost',
              size: 'icon-xs',
              class: '-ml-1.5 -mr-0.5',
              'aria-label': isExpanded(row.original)
                ? `Tutup ${row.original.name}`
                : `Buka ${row.original.name}`,
              'aria-expanded': isExpanded(row.original),
              onClick: (event: Event) => {
                event.stopPropagation()
                toggleGroup(row.original)
              },
            },
            () => h(isExpanded(row.original) ? ChevronUp : ChevronDown),
          )
        : '',
  },
  {
    id: 'no',
    header: 'No',
    size: 48,
    enableSorting: false,
    meta: { align: 'center', mobile: 'hide', fixed: true },
    cell: ({ row }) => (row.original.isChild ? '' : row.original.no),
  },
  {
    id: 'name',
    header: 'Mata Pelajaran',
    enableSorting: false,
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) =>
      row.original.isChild
        ? h('div', { class: 'flex gap-2 pl-4' }, [
            h('span', { class: 'w-4 shrink-0' }, row.original.no),
            h('span', { class: 'min-w-0' }, row.original.name),
          ])
        : row.original.name,
  },
  scoreCell('score', 'Nilai', (row) => number(row.score)),
  scoreCell('predicate', 'Predikat', (row) => row.predicate ?? '-'),
  scoreCell('complete', 'Ketuntasan', (row) => completeText(row.isComplete)),
]

const footerRows = computed(() => [
  ['Jumlah', number(props.summary.total)],
  ['Rata-rata', number(props.summary.average)],
  [
    'Peringkat',
    props.summary.rank === null
      ? '-'
      : `${props.summary.rank} dari ${props.students.length} siswa`,
  ],
])

const number = (value: number | null) =>
  value === null ? '-' : value.toLocaleString('id-ID')

function submit() {
  emit('save', {
    ...form.value,
    extracurriculars: form.value.extracurriculars.filter(
      (item) => item.name.trim() !== '',
    ),
  })
}
</script>

<template>
  <CardContent class="min-h-0 flex-1 space-y-4 overflow-auto px-4 pt-2 pb-4">
    <Card
      v-for="group in detailGroups"
      :key="group.title"
      gap="none"
    >
      <CardHeader standard>
        <CardTitle size="md">{{ group.title }}</CardTitle>
      </CardHeader>
      <CardContent variant="standard">
        <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="[label, value, wide] in group.rows"
            :key="label"
            class="flex flex-col gap-0.5"
            :class="wide && 'sm:col-span-2 lg:col-span-3'"
          >
            <dt class="text-muted-foreground">{{ label }}</dt>
            <dd
              class="font-medium"
              :class="value === MISSING && 'text-warning'"
            >
              {{ value }}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="md">Nilai Mata Pelajaran</CardTitle>
      </CardHeader>
      <CardContent variant="standard">
        <DataTable
          mobile="cards"
          :columns="scoreColumns"
          :data="visibleRows"
          item-label="mata pelajaran"
          hide-pagination
          :row-clickable="(row: ScoreRow) => row.isGroup"
          @row-click="toggleGroup"
        >
          <template #footer>
            <TableRow
              v-for="([label, value], index) in footerRows"
              :key="label"
              :class="
                (visibleRows.length + index) % 2 === 0
                  ? 'bg-card hover:bg-table-stripe-hover'
                  : 'bg-table-stripe hover:bg-table-stripe-hover'
              "
            >
              <TableCell
                :colspan="3"
                class="px-4 py-1 text-right font-medium"
              >
                {{ label }}
              </TableCell>
              <TableCell
                :colspan="3"
                class="px-4 py-1 text-center font-medium"
              >
                {{ value }}
              </TableCell>
            </TableRow>
          </template>
          <template #empty>
            <DataTableEmpty message="Belum ada nilai." />
          </template>
        </DataTable>
      </CardContent>
    </Card>
    <form
      :id="`${id}-form`"
      class="space-y-4"
      @submit.prevent="submit"
    >
      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Kepribadian</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <div class="grid gap-x-4 gap-y-2 sm:grid-cols-3">
            <div
              v-for="[field, label, hint] in PERSONALITY"
              :key="field"
              class="space-y-1"
            >
              <FloatingLabelField
                :label="label"
                :for="`${id}-${field}`"
                floating
              >
                <Select
                  :model-value="form[field] ?? NONE"
                  @update:model-value="
                    (v) => form && (form[field] = fromSelect(v))
                  "
                >
                  <SelectTrigger
                    :id="`${id}-${field}`"
                    class="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="NONE">Belum dinilai</SelectItem>
                    <SelectItem
                      v-for="p in PREDICATES"
                      :key="p.value"
                      :value="p.value"
                    >
                      {{ p.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>
              <p class="text-xs text-muted-foreground">{{ hint }}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Kokurikuler</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <DataTable
            :columns="cocurricularColumns"
            :data="student.cocurriculars"
            item-label="kegiatan"
            hide-pagination
          >
            <template #empty>
              <DataTableEmpty message="Belum ada nilai kokurikuler." />
            </template>
          </DataTable>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Ekstrakurikuler</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <DataTable
            :columns="extracurricularColumns"
            :data="form.extracurriculars"
            item-label="ekstrakurikuler"
            hide-pagination
          >
            <template #empty>
              <DataTableEmpty message="Belum ada nilai ekstrakurikuler." />
            </template>
          </DataTable>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Prestasi</CardTitle>
        </CardHeader>
        <CardContent variant="standard">
          <DataTable
            :columns="achievementColumns"
            :data="student.achievements ?? []"
            item-label="prestasi"
            hide-pagination
          >
            <template #empty>
              <DataTableEmpty
                message="Belum ada prestasi. Prestasi dicatat di aplikasi Akademik."
              />
            </template>
          </DataTable>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Ketidakhadiran</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <div class="grid gap-x-4 gap-y-2 sm:grid-cols-3">
            <FloatingLabelField
              v-for="[field, label] in ABSENCE"
              :key="field"
              :label="label"
              :for="`${id}-${field}`"
              floating
            >
              <FormattedNumberInput
                :id="`${id}-${field}`"
                :model-value="form[field]"
                numeric
                suffix=" hari"
                :max-digits="3"
                @update:model-value="
                  (v) => form && (form[field] = Number(v) || 0)
                "
              />
            </FloatingLabelField>
          </div>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Catatan Wali Kelas</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <FloatingLabelField
            label="Catatan wali kelas"
            :for="`${id}-note`"
            floating
          >
            <Textarea
              :id="`${id}-note`"
              v-model="homeroomNote"
              rows="3"
              maxlength="500"
            />
          </FloatingLabelField>
        </CardContent>
      </Card>

      <Card
        v-if="isEvenSemester"
        gap="none"
      >
        <CardHeader standard>
          <CardTitle size="md">Kenaikan Kelas</CardTitle>
        </CardHeader>
        <CardContent variant="standard">
          <div class="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            <FloatingLabelField
              label="Kenaikan kelas"
              :for="`${id}-promotion`"
              floating
            >
              <Select
                :model-value="form.promotionStatus ?? NONE"
                @update:model-value="
                  (v) => form && (form.promotionStatus = fromSelect(v))
                "
              >
                <SelectTrigger
                  :id="`${id}-promotion`"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="NONE">Belum ditentukan</SelectItem>
                  <SelectItem value="PROMOTED">Naik ke kelas</SelectItem>
                  <SelectItem value="RETAINED">Tinggal di kelas</SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
            <FloatingLabelField
              label="Kelas tujuan"
              :for="`${id}-target`"
              floating
            >
              <Input
                :id="`${id}-target`"
                v-model="promotionTarget"
                maxlength="50"
              />
            </FloatingLabelField>
          </div>
        </CardContent>
      </Card>
    </form>
  </CardContent>

  <CardFooter class="justify-end gap-2">
    <Button
      type="button"
      :disabled="saving"
      @click="submit"
    >
      <Loader2
        v-if="saving"
        class="animate-spin"
      />
      <Save v-else />
      Simpan
    </Button>
  </CardFooter>

  <AlertDialog :open="pendingId !== null">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Buang perubahan?</AlertDialogTitle>
        <AlertDialogDescription>
          Perubahan siswa ini belum disimpan.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel @click="pendingId = null">Batal</AlertDialogCancel>
        <AlertDialogAction @click="discard">Buang</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
