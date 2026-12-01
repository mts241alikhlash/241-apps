<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { ChevronLeft, ChevronRight, Loader2, Printer } from '@lucide/vue'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { HomeroomStudent, PredicateLetter } from '../api/homeroomApi'

export interface StudentSubjectScore {
  subjectId: string
  name: string
  score: number | null
  predicate: string | null
  isComplete: boolean | null
}

const props = defineProps<{
  student: HomeroomStudent
  students: HomeroomStudent[]
  scores: StudentSubjectScore[]
  summary: { total: number; average: number | null; rank: number | null }
  isEvenSemester: boolean
  saving: boolean
  gradeName: string
  classroomCode: string
  studentNisn: string | null
}>()

const emit = defineEmits<{
  save: [student: HomeroomStudent, andNext: boolean]
  select: [enrollmentId: string]
  print: []
}>()

const NONE = 'none'
const PREDICATES: PredicateLetter[] = ['A', 'B', 'C', 'D']
const PERSONALITY = [
  [
    'worshipConduct',
    'Ibadah',
    'Pelaksanaan ibadah: shalat, infaq, pengajian, dan lainnya',
  ],
  [
    'moralConduct',
    'Akhlak',
    'Menjaga lisan, sikap, dan perbuatan, termasuk kedisiplinan',
  ],
  [
    'diligence',
    'Kerajinan',
    'Pelaksanaan PR, keaktifan belajar, prestasi, dan lainnya',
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

const details = computed(() => [
  ['Nama', props.student.studentName ?? '-'],
  ['NIS', props.student.studentNis ?? '-'],
  ['NISN', props.studentNisn ?? '-'],
  ['Tingkat', props.gradeName],
  ['Kelas', props.classroomCode],
  ['Rata-rata', number(props.summary.average)],
  ['Peringkat', `${props.summary.rank ?? '-'} dari ${props.students.length}`],
])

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
    header: 'Predikat',
    meta: { align: 'center' },
    cell: ({ row }) => row.original.grade ?? '-',
  },
  {
    id: 'description',
    header: 'Deskripsi',
    meta: { align: 'left' },
    cell: ({ row }) => row.original.description ?? '-',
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
    id: 'note',
    header: 'Keterangan',
    meta: { align: 'left' },
    cell: ({ row }) => row.original.note,
  },
]

const position = computed(() =>
  props.students.findIndex(
    (s) => s.enrollmentId === props.student.enrollmentId,
  ),
)
const previousId = computed(
  () => props.students[position.value - 1]?.enrollmentId ?? null,
)
const nextId = computed(
  () => props.students[position.value + 1]?.enrollmentId ?? null,
)

function go(enrollmentId: string | null) {
  if (!enrollmentId) return
  if (dirty.value) pendingId.value = enrollmentId
  else emit('select', enrollmentId)
}

function discard() {
  const target = pendingId.value
  pendingId.value = null
  if (target) emit('select', target)
}

const textField = (
  field: 'promotionTarget' | 'homeroomNote' | 'cocurricularNote' | 'parentNote',
) =>
  computed({
    get: () => form.value[field] ?? '',
    set: (value: string | number) => {
      form.value[field] = String(value) || null
    },
  })
const promotionTarget = textField('promotionTarget')
const homeroomNote = textField('homeroomNote')
const cocurricularNote = textField('cocurricularNote')
const parentNote = textField('parentNote')

const fromSelect = <T extends string>(value: AcceptableValue): T | null =>
  value === NONE ? null : (value as T)

const number = (value: number | null) =>
  value === null ? '-' : value.toLocaleString('id-ID')

function submit(andNext: boolean) {
  emit(
    'save',
    {
      ...form.value,
      extracurriculars: form.value.extracurriculars.filter(
        (item) => item.name.trim() !== '',
      ),
    },
    andNext,
  )
}
</script>

<template>
  <CardContent class="min-h-0 flex-1 space-y-4 overflow-auto px-4 pt-2 pb-4">
    <div class="flex justify-end">
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Siswa sebelumnya"
          :disabled="!previousId"
          @click="go(previousId)"
        >
          <ChevronLeft />
        </Button>
        <Select
          :model-value="student.enrollmentId"
          @update:model-value="(v) => go(String(v))"
        >
          <SelectTrigger
            class="w-56"
            aria-label="Pilih siswa"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="s in students"
              :key="s.enrollmentId"
              :value="s.enrollmentId"
            >
              {{ s.studentName ?? '-' }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="icon"
          aria-label="Siswa berikutnya"
          :disabled="!nextId"
          @click="go(nextId)"
        >
          <ChevronRight />
        </Button>
      </div>
    </div>

    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="md">Data Siswa</CardTitle>
      </CardHeader>
      <CardContent variant="standard">
        <dl class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div
            v-for="[label, value] in details"
            :key="label"
            class="flex flex-col gap-0.5"
          >
            <dt class="text-muted-foreground">{{ label }}</dt>
            <dd class="font-medium">{{ value }}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="md">Nilai Mata Pelajaran</CardTitle>
      </CardHeader>
      <CardContent variant="flush">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mata Pelajaran</TableHead>
                <TableHead class="text-center">Nilai</TableHead>
                <TableHead class="text-center">Predikat</TableHead>
                <TableHead class="text-center">Ketuntasan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="s in scores"
                :key="s.subjectId"
              >
                <TableCell>{{ s.name }}</TableCell>
                <TableCell class="text-center tabular-nums">{{
                  number(s.score)
                }}</TableCell>
                <TableCell class="text-center">{{
                  s.predicate ?? '-'
                }}</TableCell>
                <TableCell class="text-center">{{
                  s.isComplete === null
                    ? '-'
                    : s.isComplete
                      ? 'Tuntas'
                      : 'Belum'
                }}</TableCell>
              </TableRow>
              <TableRow v-if="scores.length === 0">
                <TableCell
                  colspan="4"
                  class="text-center text-muted-foreground"
                  >Belum ada nilai.</TableCell
                >
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
    <form
      :id="`${id}-form`"
      class="space-y-4"
      @submit.prevent="submit(false)"
    >
      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Kokurikuler</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <FloatingLabelField
            label="Deskripsi kegiatan kokurikuler"
            :for="`${id}-cocurricular`"
            floating
          >
            <Textarea
              :id="`${id}-cocurricular`"
              v-model="cocurricularNote"
              rows="3"
              maxlength="1000"
            />
          </FloatingLabelField>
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
                    <SelectItem :value="NONE">-</SelectItem>
                    <SelectItem
                      v-for="p in PREDICATES"
                      :key="p"
                      :value="p"
                    >
                      {{ p }}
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
                  <SelectItem :value="NONE">-</SelectItem>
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
      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Tanggapan Orang Tua/Wali</CardTitle>
        </CardHeader>
        <CardContent variant="standard">
          <FloatingLabelField
            label="Tanggapan orang tua/wali"
            :for="`${id}-parent`"
            floating
          >
            <Textarea
              :id="`${id}-parent`"
              v-model="parentNote"
              aria-label="Tanggapan orang tua/wali"
              rows="3"
              maxlength="500"
            />
          </FloatingLabelField>
        </CardContent>
      </Card>
    </form>
  </CardContent>

  <CardFooter class="justify-end gap-2">
    <Button
      type="button"
      variant="outline"
      @click="emit('print')"
    >
      <Printer />
      Cetak Rapor
    </Button>
    <Button
      type="button"
      variant="outline"
      :disabled="saving"
      @click="submit(false)"
    >
      Simpan
    </Button>
    <Button
      type="button"
      :disabled="saving || !nextId"
      @click="submit(true)"
    >
      <Loader2
        v-if="saving"
        class="animate-spin"
      />
      Simpan &amp; berikutnya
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
