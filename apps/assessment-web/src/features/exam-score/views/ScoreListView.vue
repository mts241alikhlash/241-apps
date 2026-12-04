<script setup lang="ts">
import { computed, onMounted, ref, useId, watch } from 'vue'
import { Filter, Loader2, Pencil, Save } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { useSsoApps } from '@mts241alikhlash/platform/auth'
import {
  AppCombobox,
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
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { AcademicPeriodFilter, semesterApi } from '@/features/lookup/semester'
import {
  classroomApi,
  gradeIdOf,
  gradeLabelOf,
  gradeLevelOf,
} from '@/features/lookup/classroom'
import type { Classroom } from '@/features/lookup/classroom'
import { studentApi, type StudentRef } from '@/features/lookup/student'
import { subjectApi } from '@/features/lookup/subject'
import { examScoreApi } from '../api/examScoreApi'
import { buildScoreColumns } from '../components/scoreColumns'
import { useScoreList } from '../composables/useScoreList'
import { withAbsentStudents } from '../composables/withAbsentStudents'
import type { ExamAdjustments, ExamAdjustmentScope, ExamScore } from '../types'

interface Option {
  value: string
  label: string
}

const NO_PERIOD = 'tanpa-periode'
const PERIOD_ORDER: Record<string, number> = { MIDTERM: 0, FINAL: 1 }
const periodKeyOf = (row: ExamScore) => row.eventId ?? NO_PERIOD
const periodNameOf = (row: ExamScore) => row.eventName ?? 'Tanpa periode'

const filterId = useId()
const mobileFilterId = useId()

const page = ref(1)
const pageSize = ref(25)
const semesterId = ref('')
const periodKey = ref('')
const gradeId = ref('')
const classroomId = ref('')
const subjectId = ref('')
const search = ref('')
const filterOpen = ref(false)
const classrooms = ref<Classroom[]>([])
const subjects = ref<{ id: string; name: string }[]>([])
const roster = ref<StudentRef[]>([])

const { scores, loading, listError, refresh } = useScoreList({ semesterId })

const subjectById = computed(
  () => new Map(subjects.value.map((s) => [s.id, s.name])),
)
const classroomById = computed(
  () => new Map(classrooms.value.map((c) => [c.id, c])),
)
const gradeLabelById = computed(() => {
  const map = new Map<string, string>()
  for (const classroom of classrooms.value) {
    const id = gradeIdOf(classroom)
    if (id && !map.has(id)) map.set(id, gradeLabelOf(classroom))
  }
  return map
})

const gradeNameOf = (row: ExamScore) =>
  gradeLabelById.value.get(row.gradeId) ??
  gradeLabelOf(classroomById.value.get(row.classroomId))
const classroomNameOf = (row: ExamScore) =>
  row.classroomName ?? classroomById.value.get(row.classroomId)?.code ?? '-'

const byLabel = (a: Option, b: Option) =>
  a.label.localeCompare(b.label, 'id', { numeric: true })

const levelOfClassroom = (id: string) =>
  gradeLevelOf(classroomById.value.get(id)) ?? 0

const periodOptions = computed<Option[]>(() => {
  const seen = new Map<string, { label: string; order: number }>()
  for (const row of scores.value) {
    const key = periodKeyOf(row)
    if (!seen.has(key)) {
      seen.set(key, {
        label: periodNameOf(row),
        order: PERIOD_ORDER[row.examType ?? ''] ?? 2,
      })
    }
  }
  return [...seen.entries()]
    .sort(
      ([, a], [, b]) =>
        a.order - b.order ||
        a.label.localeCompare(b.label, 'id', { numeric: true }),
    )
    .map(([value, p]) => ({ value, label: p.label }))
})

const inPeriod = computed(() =>
  scores.value.filter((row) => periodKeyOf(row) === periodKey.value),
)

const gradeOptions = computed<Option[]>(() => {
  const seen = new Map<string, { label: string; level: number }>()
  for (const row of inPeriod.value) {
    if (!seen.has(row.gradeId)) {
      seen.set(row.gradeId, {
        label: gradeNameOf(row),
        level: levelOfClassroom(row.classroomId),
      })
    }
  }
  return [...seen.entries()]
    .sort(([, a], [, b]) => a.level - b.level || a.label.localeCompare(b.label))
    .map(([value, g]) => ({ value, label: g.label }))
})

const inGrade = computed(() =>
  inPeriod.value.filter((row) => row.gradeId === gradeId.value),
)

const classroomOptions = computed<Option[]>(() => {
  const seen = new Map<string, string>()
  for (const row of inGrade.value) {
    seen.set(row.classroomId, classroomNameOf(row))
  }
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort(byLabel)
})

const inClassroom = computed(() =>
  inGrade.value.filter((row) => row.classroomId === classroomId.value),
)

const subjectOptions = computed<Option[]>(() => {
  const seen = new Map<string, string>()
  for (const row of inClassroom.value) {
    seen.set(row.subjectId, subjectById.value.get(row.subjectId) ?? '-')
  }
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort(byLabel)
})

const isSelectionComplete = computed(
  () =>
    periodKey.value !== '' &&
    gradeId.value !== '' &&
    classroomId.value !== '' &&
    subjectId.value !== '',
)

const adjustments = ref<ExamAdjustments | null>(null)
const editing = ref(false)
const saving = ref(false)
const draft = ref<Record<string, string>>({})

const adjustmentScope = computed<ExamAdjustmentScope | null>(() => {
  if (!isSelectionComplete.value) return null
  const first = inClassroom.value.find(
    (row) => row.subjectId === subjectId.value,
  )
  if (!first) return null
  return {
    classroomId: first.classroomId,
    subjectId: first.subjectId,
    semesterId: first.semesterId,
    examTitle: first.examTitle,
    eventName: first.eventName ?? undefined,
    examType: first.examType ?? undefined,
  }
})

const adjustedByStudent = computed(
  () =>
    new Map(
      (adjustments.value?.rows ?? []).map((row) => [
        row.studentId,
        row.adjustedScore,
      ]),
    ),
)

const selectedRows = computed<ExamScore[]>(() => {
  if (!isSelectionComplete.value) return []
  return withAbsentStudents(
    inClassroom.value.filter((row) => row.subjectId === subjectId.value),
    roster.value,
  ).map((row) => ({
    ...row,
    adjustedScore: adjustedByStudent.value.get(row.studentId) ?? null,
  }))
})

const rows = computed<ExamScore[]>(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return selectedRows.value
    .filter(
      (row) =>
        !keyword ||
        (row.studentName ?? '').toLocaleLowerCase('id').includes(keyword) ||
        (row.studentNis ?? '').toLocaleLowerCase('id').includes(keyword),
    )
    .sort((a, b) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id', {
        numeric: true,
      }),
    )
})

const nisnByStudent = computed(
  () => new Map(roster.value.map((student) => [student.id, student.nisn])),
)
const nisnOf = (row: ExamScore) => nisnByStudent.value.get(row.studentId) || '-'
const columns = computed(() =>
  buildScoreColumns({
    nisn: nisnOf,
    edit: editing.value
      ? {
          value: (row) => draft.value[row.studentId] ?? '',
          set: (row, value) => {
            draft.value[row.studentId] = value
          },
        }
      : null,
  }),
)

async function loadAdjustments() {
  const scope = adjustmentScope.value
  editing.value = false
  if (!scope) {
    adjustments.value = null
    return
  }
  try {
    adjustments.value = (await examScoreApi.getAdjustments(scope)).data.data
  } catch {
    adjustments.value = null
  }
}

watch(
  () => JSON.stringify(adjustmentScope.value),
  () => void loadAdjustments(),
)

function startEditing() {
  draft.value = Object.fromEntries(
    selectedRows.value.map((row) => [
      row.studentId,
      row.adjustedScore === null || row.adjustedScore === undefined
        ? ''
        : String(row.adjustedScore),
    ]),
  )
  editing.value = true
}

async function saveAdjustments() {
  const scope = adjustmentScope.value
  if (!scope) return
  saving.value = true
  try {
    await examScoreApi.saveAdjustments(
      scope,
      selectedRows.value.map((row) => {
        const value = (draft.value[row.studentId] ?? '').trim()
        return {
          studentId: row.studentId,
          adjustedScore: value === '' ? null : Math.min(100, Number(value)),
        }
      }),
    )
    toast.success('Nilai ubah disimpan.')
    await loadAdjustments()
  } finally {
    saving.value = false
  }
}

const emptyMessage = computed(() => {
  if (!semesterId.value) {
    return 'Pilih tahun ajaran dan semester terlebih dahulu.'
  }
  if (scores.value.length === 0) {
    return 'Belum ada nilai ujian yang terkirim untuk semester ini.'
  }
  if (!isSelectionComplete.value) {
    return 'Pilih periode, tingkat, kelas, dan mata pelajaran terlebih dahulu.'
  }
  if (search.value.trim()) return 'Tidak ada siswa yang cocok dengan pencarian.'
  return 'Belum ada nilai untuk pilihan ini.'
})

const activeFiltersCount = computed(
  () =>
    (periodKey.value ? 1 : 0) +
    (gradeId.value ? 1 : 0) +
    (classroomId.value ? 1 : 0) +
    (subjectId.value ? 1 : 0),
)

function resetFilters() {
  periodKey.value = ''
  gradeId.value = ''
  classroomId.value = ''
  subjectId.value = ''
}

function pick(target: { value: string }, options: Option[]) {
  if (options.length === 1) target.value = options[0].value
  else if (!options.some((o) => o.value === target.value)) target.value = ''
}

watch(periodOptions, (options) => pick(periodKey, options), { immediate: true })
watch(gradeOptions, (options) => pick(gradeId, options), { immediate: true })
watch(classroomOptions, (options) => pick(classroomId, options), {
  immediate: true,
})
watch(subjectOptions, (options) => pick(subjectId, options), {
  immediate: true,
})
watch([semesterId, search, periodKey, gradeId, classroomId, subjectId], () => {
  page.value = 1
})

async function loadRoster() {
  const termId = semesterId.value || inClassroom.value[0]?.semesterId
  if (!termId || !classroomId.value) {
    roster.value = []
    return
  }
  const res = await studentApi.getStudents({
    classroomId: classroomId.value,
    semesterId: termId,
    limit: PAGINATION.REFERENCE_LIMIT,
  })
  roster.value = res.data?.data ?? []
}

watch([classroomId, semesterId], () => void loadRoster())

const { apps: ssoApps, load: loadSsoApps } = useSsoApps()

const offlineScoresUrl = computed(() => {
  const exam = ssoApps.value.find((app) => app.key === 'exam')
  return exam ? new URL('/exam/offline-scores', exam.url).toString() : null
})

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

async function loadLookups() {
  const [classroomRes, subjectRes] = await Promise.all([
    classroomApi.getClassrooms({ limit: PAGINATION.REFERENCE_LIMIT }),
    subjectApi.getSubjects({ limit: PAGINATION.REFERENCE_LIMIT }),
  ])
  classrooms.value = classroomRes.data?.data ?? []
  subjects.value = subjectRes.data?.data ?? []
}

async function loadSemester() {
  if (semesterId.value) return
  try {
    const response = await semesterApi.getSemesters({
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    const list = response.data?.data ?? []
    const chosen = list.find((item) => item.isActive) ?? list[0]
    if (chosen) semesterId.value = chosen.id
  } catch {
    semesterId.value = ''
  }
}

onMounted(() => {
  void loadSsoApps()
  void loadLookups()
  void loadSemester()
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Nilai Ujian</CardTitle>
        <div
          v-if="!editing"
          class="flex shrink-0 gap-2"
        >
          <Button
            v-if="offlineScoresUrl"
            variant="outline"
            as-child
          >
            <a :href="offlineScoresUrl">Isi Nilai Offline</a>
          </Button>
          <Button
            v-if="adjustments?.canEdit && selectedRows.length > 0"
            @click="startEditing"
          >
            <Pencil />
            Ubah
          </Button>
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
          :columns="columns"
          :data="rows"
          :page="page"
          :page-size="pageSize"
          :hide-pagination="rows.length <= 25"
          :is-loading="loading"
          item-label="nilai"
          @update:page="page = $event"
          @update:page-size="changePageSize"
        >
          <template #filters>
            <div class="flex flex-col gap-2">
              <div
                class="flex items-end sm:[&>*:not(:first-child)]:-ml-px sm:[&>*:not(:first-child)_:is(button,input)]:rounded-l-none sm:[&>*:not(:last-child)_:is(button,input)]:rounded-r-none sm:[&>*:focus-within]:z-10"
              >
                <AcademicPeriodFilter v-model:semester-id="semesterId" />

                <FloatingLabelField
                  label="Periode"
                  :for="`${filterId}-period`"
                  class="w-80 shrink-0"
                  floating
                >
                  <Select v-model="periodKey">
                    <SelectTrigger
                      :id="`${filterId}-period`"
                      class="w-full"
                    >
                      <SelectValue placeholder="Pilih periode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="p in periodOptions"
                        :key="p.value"
                        :value="p.value"
                      >
                        {{ p.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FloatingLabelField>
              </div>
              <div
                class="flex items-end sm:[&>*:not(:first-child)]:-ml-px sm:[&>*:not(:first-child)_:is(button,input)]:rounded-l-none sm:[&>*:not(:last-child)_:is(button,input)]:rounded-r-none sm:[&>*:focus-within]:z-10"
              >
                <FloatingLabelField
                  label="Tingkat"
                  :for="`${filterId}-grade`"
                  class="w-fit min-w-28"
                  floating
                >
                  <Select
                    v-model="gradeId"
                    :disabled="periodKey === ''"
                  >
                    <SelectTrigger
                      :id="`${filterId}-grade`"
                      class="w-full"
                    >
                      <SelectValue placeholder="Pilih tingkat" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="g in gradeOptions"
                        :key="g.value"
                        :value="g.value"
                      >
                        {{ g.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FloatingLabelField>

                <FloatingLabelField
                  label="Kelas"
                  :for="`${filterId}-classroom`"
                  class="w-fit min-w-28"
                  floating
                >
                  <Select
                    v-model="classroomId"
                    :disabled="gradeId === ''"
                  >
                    <SelectTrigger
                      :id="`${filterId}-classroom`"
                      class="w-full"
                    >
                      <SelectValue placeholder="Pilih kelas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="c in classroomOptions"
                        :key="c.value"
                        :value="c.value"
                      >
                        {{ c.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FloatingLabelField>

                <FloatingLabelField
                  label="Mata Pelajaran"
                  :for="`${filterId}-subject`"
                  class="w-56 shrink-0"
                  floating
                >
                  <AppCombobox
                    v-model="subjectId"
                    :clearable="false"
                    :options="subjectOptions"
                    :disabled="classroomId === ''"
                    placeholder="Pilih mapel"
                    search-placeholder="Cari mata pelajaran..."
                    empty-text="Mata pelajaran tidak ditemukan."
                  />
                </FloatingLabelField>
              </div>
            </div>
          </template>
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
          <template #mobile-filter>
            <Button
              variant="outline"
              class="relative shrink-0"
              @click="filterOpen = true"
            >
              <Filter class="size-4" />
              Filter
              <span
                v-if="activeFiltersCount"
                class="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
              >
                {{ activeFiltersCount }}
              </span>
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
          @click="saveAdjustments"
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
          <DialogTitle>Filter Nilai Ujian</DialogTitle>
          <DialogDescription>
            Pilih tahun ajaran, semester, periode, tingkat, kelas, dan mata
            pelajaran.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="semesterId"
            full-width
          />

          <FloatingLabelField
            label="Periode"
            :for="`${mobileFilterId}-period`"
            floating
          >
            <Select v-model="periodKey">
              <SelectTrigger
                :id="`${mobileFilterId}-period`"
                class="w-full"
              >
                <SelectValue placeholder="Pilih periode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="p in periodOptions"
                  :key="p.value"
                  :value="p.value"
                >
                  {{ p.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            label="Tingkat"
            :for="`${mobileFilterId}-grade`"
            floating
          >
            <Select
              v-model="gradeId"
              :disabled="periodKey === ''"
            >
              <SelectTrigger
                :id="`${mobileFilterId}-grade`"
                class="w-full"
              >
                <SelectValue placeholder="Pilih tingkat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="g in gradeOptions"
                  :key="g.value"
                  :value="g.value"
                >
                  {{ g.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            label="Kelas"
            :for="`${mobileFilterId}-classroom`"
            floating
          >
            <Select
              v-model="classroomId"
              :disabled="gradeId === ''"
            >
              <SelectTrigger
                :id="`${mobileFilterId}-classroom`"
                class="w-full"
              >
                <SelectValue placeholder="Pilih kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="c in classroomOptions"
                  :key="c.value"
                  :value="c.value"
                >
                  {{ c.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            label="Mata Pelajaran"
            :for="`${mobileFilterId}-subject`"
            floating
          >
            <AppCombobox
              v-model="subjectId"
              :clearable="false"
              :options="subjectOptions"
              :disabled="classroomId === ''"
              placeholder="Pilih mapel"
              search-placeholder="Cari mata pelajaran..."
              empty-text="Mata pelajaran tidak ditemukan."
            />
          </FloatingLabelField>
        </DialogBody>
        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            variant="outline"
            :disabled="activeFiltersCount === 0"
            @click="resetFilters"
          >
            Atur Ulang
          </Button>
          <Button @click="filterOpen = false"> Tutup </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
