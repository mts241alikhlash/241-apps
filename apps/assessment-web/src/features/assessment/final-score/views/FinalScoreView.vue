<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  CloudUpload,
  Filter,
  Loader2,
  Pencil,
  Printer,
  Save,
  Send,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Input } from '@mts241alikhlash/ui/input'
import { ActionCell, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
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
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
import FinalScoreDetailDialog from '../components/FinalScoreDetailDialog.vue'
import ManualScoreMark from '../components/ManualScoreMark.vue'
import SubjectFilter from '../components/SubjectFilter.vue'
import HomeroomFilters from '../../homeroom/components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../../homeroom/components/HomeroomFilterDialog.vue'
import { useHomeroomClassroom } from '../../homeroom/composables/useHomeroomClassroom'
import { RdmPushDialog, rdmApi } from '../../rdm'
import {
  finalScoreApi,
  type ClassFinalScores,
  type FinalScoreStudent,
} from '../api/finalScoreApi'

type StudentRow = FinalScoreStudent & { no: number }

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom(finalScoreApi.getClassrooms)

const classData = ref<ClassFinalScores | null>(null)
const selectedSubjectId = ref('')
const loading = ref(false)
const filterOpen = ref(false)
const detailOpen = ref(false)
const detailStudent = ref<FinalScoreStudent | null>(null)

function openStudent(row: FinalScoreStudent) {
  detailStudent.value = row
  detailOpen.value = true
}

const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)

const subjects = computed(() =>
  [...(classData.value?.subjects ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, 'id'),
  ),
)

const current = computed(() => {
  const subject = subjects.value.find(
    (s) => s.subjectId === selectedSubjectId.value,
  )
  if (!subject || !classroomId.value) return null
  return {
    classroomId: classroomId.value,
    subjectId: subject.subjectId,
    subjectName: subject.name,
    passingScore: subject.passingScore,
    canEditManual: subject.canEditManual ?? false,
    teachingAssignmentId: subject.teachingAssignmentId ?? null,
    submission: subject.submission ?? null,
    hasUnsentChanges: subject.hasUnsentChanges ?? false,
    students:
      !subject.canEditManual && !subject.submission ? [] : subject.students,
  }
})

const sentAt = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
})

const sendStatus = computed(() => {
  const target = current.value
  if (!target) return null
  if (!target.submission) return 'Belum dikirim ke wali kelas'
  const by = target.submission.submittedByName
    ? ` oleh ${target.submission.submittedByName}`
    : ''
  const sent = `Dikirim ${sentAt.format(new Date(target.submission.submittedAt))}${by}`
  return target.canEditManual && target.hasUnsentChanges
    ? `${sent} · Ada perubahan yang belum dikirim`
    : sent
})

const rdmConfigured = ref(false)
const rdmOpen = ref(false)

onMounted(async () => {
  try {
    rdmConfigured.value = (await rdmApi.getAccount()).data.data.configured
  } catch {
    rdmConfigured.value = false
  }
})

const confirmSendOpen = ref(false)
const sending = ref(false)

async function sendToHomeroom() {
  const target = current.value
  if (!target) return
  sending.value = true
  try {
    await finalScoreApi.submit(
      target.classroomId,
      target.subjectId,
      selectedSemesterId.value || undefined,
    )
    confirmSendOpen.value = false
    toast.success('Nilai dikirim ke wali kelas.')
    await load()
  } catch {
    toast.error('Gagal mengirim nilai ke wali kelas.')
  } finally {
    sending.value = false
  }
}

const editing = ref(false)
const saving = ref(false)
const draft = ref<Record<string, string>>({})

function startEditing() {
  draft.value = Object.fromEntries(
    (current.value?.students ?? []).map((s) => [
      s.enrollmentId,
      s.manualScore === null || s.manualScore === undefined
        ? ''
        : String(s.manualScore),
    ]),
  )
  editing.value = true
}

async function saveManual() {
  const target = current.value
  if (!target) return
  saving.value = true
  try {
    await finalScoreApi.saveManual(
      target.classroomId,
      target.subjectId,
      target.students.map((s) => {
        const value = (draft.value[s.enrollmentId] ?? '').trim()
        return {
          enrollmentId: s.enrollmentId,
          score: value === '' ? null : Math.min(100, Number(value)),
        }
      }),
      selectedSemesterId.value || undefined,
    )
    editing.value = false
    toast.success('Nilai ubah disimpan.')
    await load()
  } catch {
    toast.error('Gagal menyimpan nilai ubah.')
  } finally {
    saving.value = false
  }
}

const printing = ref(false)

async function print() {
  const target = current.value
  if (!target) return
  printing.value = true
  try {
    const res = await finalScoreApi.downloadPdf(
      target.classroomId,
      target.subjectId,
      selectedSemesterId.value || undefined,
    )
    window.open(URL.createObjectURL(res.data), '_blank', 'noopener')
  } catch {
    toast.error('Gagal mencetak nilai akhir.')
  } finally {
    printing.value = false
  }
}

const number = (value: number | null) =>
  value === null
    ? '-'
    : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

const studentRows = computed<StudentRow[]>(() =>
  [...(current.value?.students ?? [])]
    .sort((a, b) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
    )
    .map((student, index) => ({ ...student, no: index + 1 })),
)

const center = (
  id: string,
  header: string,
  read: (row: StudentRow) => string,
): ColumnDef<StudentRow> => ({
  id,
  header,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const PART_COLUMNS = [
  ['sumatif', 'Rerata Sumatif'],
  ['sas', 'ASAS'],
] as const

const typeColumns = computed(() =>
  PART_COLUMNS.filter(([key]) =>
    studentRows.value.some((row) => row[key] !== null),
  ).map(([key, header]) => center(key, header, (row) => number(row[key]))),
)

const studentColumns = computed<ColumnDef<StudentRow>[]>(() => [
  {
    id: 'no',
    header: 'No',
    size: 48,
    meta: { align: 'center', mobile: 'hide' },
    cell: ({ row }) => row.original.no,
  },
  {
    id: 'name',
    header: 'Nama',
    size: 220,
    meta: { align: 'left', strong: true, mobile: 'title', sortable: true },
    accessorFn: (row) => row.studentName ?? '',
    cell: ({ row }) => row.original.studentName ?? '-',
  },
  center('nis', 'NIS', (row) => row.studentNis ?? '-'),
  center('nisn', 'NISN', (row) => row.studentNisn ?? '-'),
  ...typeColumns.value,
  {
    id: 'score',
    header: 'Nilai Akhir',
    size: 128,
    meta: {
      align: 'center',
      mobileLabel: 'Nilai Akhir',
      mobileValue: (row: StudentRow) =>
        row.manualScore === null || row.manualScore === undefined
          ? number(row.score)
          : `${number(row.score)} (diubah)`,
    },
    cell: ({ row }) => {
      const student = row.original
      if (editing.value)
        return h(Input, {
          modelValue: draft.value[student.enrollmentId] ?? '',
          inputmode: 'numeric',
          maxlength: 5,
          class: 'mx-auto w-20 text-center',
          placeholder: number(student.calculatedScore ?? student.score),
          'aria-label': `Nilai ubah ${student.studentName ?? ''}`,
          'data-row-click-ignore': '',
          'onUpdate:modelValue': (v: string | number) => {
            draft.value[student.enrollmentId] = String(v).replace(
              /[^0-9.]/g,
              '',
            )
          },
        })
      if (student.manualScore === null || student.manualScore === undefined)
        return number(student.score)
      return h(ManualScoreMark, {
        score: number(student.score),
        original: number(student.calculatedScore ?? null),
      })
    },
  },
  {
    ...center('predicate', 'Predikat', (row) => row.predicate ?? '-'),
    size: 88,
  },
  {
    id: 'complete',
    header: 'Ketuntasan',
    size: 104,
    meta: {
      align: 'center',
      mobileLabel: 'Ketuntasan',
      mobileValue: (row: StudentRow) =>
        row.isComplete === null ? '-' : row.isComplete ? 'Tuntas' : 'Belum',
    },
    cell: ({ row }) =>
      row.original.isComplete === null
        ? '-'
        : h(
            Badge,
            { variant: row.original.isComplete ? 'success' : 'destructive' },
            () => (row.original.isComplete ? 'Tuntas' : 'Belum'),
          ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    size: 56,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Rincian',
        hideEdit: true,
        hideDelete: true,
        onView: () => openStudent(row.original),
      }),
  },
])

const emptyMessage = computed(() => {
  if (classroomOptions.value.length === 0)
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  if (!classroomId.value) return 'Pilih tingkat dan kelas terlebih dahulu.'
  if (subjects.value.length === 0) return 'Belum ada nilai di kelas ini.'
  if (!current.value) return 'Pilih mata pelajaran terlebih dahulu.'
  if (!current.value.canEditManual && !current.value.submission)
    return 'Guru pengampu belum mengirim nilai mapel ini.'
  return 'Belum ada siswa di kelas ini.'
})

async function load() {
  if (!classroomId.value) {
    classData.value = null
    return
  }
  loading.value = true
  try {
    classData.value = (
      await finalScoreApi.getClassroom(
        classroomId.value,
        selectedSemesterId.value || undefined,
      )
    ).data.data
  } catch {
    classData.value = null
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

watch(subjects, (list) => {
  if (list.length === 1) selectedSubjectId.value = list[0].subjectId
  else if (!list.some((s) => s.subjectId === selectedSubjectId.value))
    selectedSubjectId.value = ''
})

watch([classroomId, selectedSemesterId], () => void load(), {
  immediate: true,
})
watch([selectedSubjectId, classroomId], () => {
  editing.value = false
})

onMounted(() => void loadSemesters())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="min-w-0">
          <CardTitle size="lg">Nilai Akhir</CardTitle>
          <p
            v-if="sendStatus"
            class="text-muted-foreground mt-1 text-sm"
          >
            {{ sendStatus }}
          </p>
        </div>
        <div
          v-if="current && !editing"
          class="flex shrink-0 gap-2"
        >
          <Button
            variant="outline"
            :disabled="studentRows.length === 0 || printing"
            @click="print"
          >
            <Printer />
            Cetak
          </Button>
          <Button
            v-if="current.canEditManual"
            variant="outline"
            @click="startEditing"
          >
            <Pencil />
            Ubah
          </Button>
          <Button
            v-if="current.canEditManual"
            :disabled="studentRows.length === 0 || sending"
            @click="confirmSendOpen = true"
          >
            <Send />
            Kirim ke Wali Kelas
          </Button>
          <Button
            v-if="
              rdmConfigured &&
              current.canEditManual &&
              current.submission &&
              current.teachingAssignmentId
            "
            variant="outline"
            @click="rdmOpen = true"
          >
            <CloudUpload />
            Kirim ke RDM
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="studentColumns"
          :data="studentRows"
          :is-loading="loading"
          :pinned-columns="{
            left: ['no', 'name'],
            right: ['score', 'predicate', 'complete', 'actions'],
          }"
          item-label="siswa"
          filter-column="name"
          filter-placeholder="Cari nama siswa"
          hide-pagination
          :row-clickable="() => true"
          @row-click="(row: StudentRow) => !editing && openStudent(row)"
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
            <SubjectFilter
              v-model="selectedSubjectId"
              :subjects="subjects"
              :disabled="!classroomId || subjects.length === 1"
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
      <CardFooter
        v-if="editing"
        class="justify-end gap-2"
      >
        <Button
          variant="outline"
          :disabled="saving"
          @click="editing = false"
        >
          Batal
        </Button>
        <Button
          :disabled="saving"
          @click="saveManual"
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

    <AlertDialog
      :open="confirmSendOpen"
      @update:open="confirmSendOpen = $event"
    >
      <AlertDialogContent class="border bg-card ring-0">
        <AlertDialogHeader>
          <AlertDialogTitle>Kirim nilai ke wali kelas?</AlertDialogTitle>
          <AlertDialogDescription>
            Nilai {{ current?.subjectName }} saat ini akan dipakai wali kelas
            untuk nilai akhir, legger, dan rapor. Perubahan setelah ini baru
            terlihat oleh wali kelas setelah Anda mengirim lagi.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="sending">Batal</AlertDialogCancel>
          <AlertDialogAction
            :disabled="sending"
            @click="sendToHomeroom"
          >
            {{ sending ? 'Mengirim...' : 'Ya, Kirim' }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <FinalScoreDetailDialog
      v-model:open="detailOpen"
      :student="detailStudent"
      :subject-name="current?.subjectName ?? 'Mata Pelajaran'"
      :passing-score="current?.passingScore ?? null"
    />

    <HomeroomFilterDialog
      v-model:open="filterOpen"
      v-model:semester-id="selectedSemesterId"
      v-model:grade-id="selectedGradeId"
      v-model:classroom-id="selectedClassroomId"
      :semesters="semesters"
      :grade-options="gradeOptions"
      :classrooms="classroomOptions"
      without-all
    >
      <SubjectFilter
        v-model="selectedSubjectId"
        :subjects="subjects"
        :disabled="!classroomId || subjects.length === 1"
        full-width
      />
    </HomeroomFilterDialog>

    <RdmPushDialog
      v-if="current?.teachingAssignmentId"
      v-model:open="rdmOpen"
      :teaching-assignment-id="current.teachingAssignmentId"
      :title="current.subjectName"
    />
  </div>
</template>
