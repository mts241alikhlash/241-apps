<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { computed, onMounted, ref, useId, watch } from 'vue'
import { useRoute } from 'vue-router'
import { FileDown, FileOutput, FileUp } from '@lucide/vue'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { AppCombobox } from '@mts241alikhlash/ui'
import { Tabs, TabsList, TabsTrigger } from '@mts241alikhlash/ui/tabs'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { AcademicPeriodFilter, semesterApi } from '@/features/lookup/semester'
import type { Semester } from '@/features/lookup/semester'
import { loadAssignments } from '@/features/lookup/teaching-assignment'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment'
import RdmFillPanel from '../components/RdmFillPanel.vue'
import RdmImportPanel from '../components/RdmImportPanel.vue'
import ScoreSheetExportPanel from '../components/ScoreSheetExportPanel.vue'
import type { RdmWorkbookKind } from '../types'

const route = useRoute()

const kind = computed<RdmWorkbookKind>(() =>
  route.meta.exportKind === 'sas' ? 'sas' : 'sumatif',
)
const pageName = computed(() =>
  kind.value === 'sas' ? 'Ekspor Nilai' : 'Impor/Ekspor Nilai',
)

const filterId = useId()

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const gradeId = ref('')
const classroomId = ref('')
const subjectId = ref('')
const assignments = ref<TeachingAssignment[]>([])
const loading = ref(false)
const tab = ref<'import' | 'export' | 'fill'>('import')

const records = computed(() =>
  assignments.value.map((assignment) => ({
    assignment,
    subjectName: assignment.subject?.name ?? '-',
    gradeId: assignment.classroom?.gradeId ?? '-',
    gradeName: gradeText(assignment.classroom?.grade?.name),
    gradeLevel: assignment.classroom?.grade?.level ?? 0,
    classroomName:
      assignment.classroom?.code ?? assignment.classroom?.name ?? '-',
  })),
)

const gradeOptions = computed(() => {
  const seen = new Map<string, { label: string; level: number }>()
  for (const r of records.value) {
    if (!seen.has(r.gradeId)) {
      seen.set(r.gradeId, { label: r.gradeName, level: r.gradeLevel })
    }
  }
  return [...seen.entries()]
    .sort(([, a], [, b]) => a.level - b.level)
    .map(([value, g]) => ({ value, label: g.label }))
})

const classroomOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const r of records.value) {
    if (r.gradeId === gradeId.value) {
      seen.set(r.assignment.classroomId, r.classroomName)
    }
  }
  return [...seen.entries()]
    .sort(([, a], [, b]) => a.localeCompare(b, 'id', { numeric: true }))
    .map(([value, label]) => ({ value, label }))
})

const subjectOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const r of records.value) {
    if (
      r.gradeId === gradeId.value &&
      r.assignment.classroomId === classroomId.value
    ) {
      seen.set(r.assignment.subjectId, r.subjectName)
    }
  }
  return [...seen.entries()]
    .sort(([, a], [, b]) => a.localeCompare(b, 'id', { numeric: true }))
    .map(([value, label]) => ({ value, label }))
})

const selected = computed(() =>
  records.value.find(
    (r) =>
      r.gradeId === gradeId.value &&
      r.assignment.classroomId === classroomId.value &&
      r.assignment.subjectId === subjectId.value,
  ),
)

const hint = computed(() => {
  if (loading.value) return ''
  if (!semesterId.value) {
    return 'Pilih tahun ajaran dan semester terlebih dahulu.'
  }
  if (assignments.value.length === 0) {
    return 'Belum ada jadwal mengajar di semester ini.'
  }
  return 'Pilih tingkat, kelas, dan mata pelajaran terlebih dahulu.'
})

async function loadAssignmentsForSemester() {
  if (!semesterId.value) {
    assignments.value = []
    return
  }
  loading.value = true
  try {
    const { rows } = await loadAssignments({
      semesterId: semesterId.value,
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    assignments.value = rows
  } finally {
    loading.value = false
  }
}

function pick(target: { value: string }, options: { value: string }[]) {
  if (options.length === 1) target.value = options[0].value
  else if (!options.some((o) => o.value === target.value)) target.value = ''
}

watch(
  kind,
  (value) => {
    tab.value = value === 'sas' ? 'fill' : 'import'
  },
  { immediate: true },
)

watch(semesterId, () => {
  gradeId.value = ''
  classroomId.value = ''
  subjectId.value = ''
  void loadAssignmentsForSemester()
})
watch(gradeOptions, (options) => pick(gradeId, options), { immediate: true })
watch(classroomOptions, (options) => pick(classroomId, options), {
  immediate: true,
})
watch(subjectOptions, (options) => pick(subjectId, options), {
  immediate: true,
})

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
        <CardTitle size="lg">{{ pageName }}</CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div
          class="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-0 sm:[&>*:not(:first-child)]:-ml-px sm:[&>*:not(:first-child)_:is(button,input)]:rounded-l-none sm:[&>*:not(:last-child)_:is(button,input)]:rounded-r-none sm:[&>*:focus-within]:z-10"
        >
          <AcademicPeriodFilter
            v-model:semester-id="semesterId"
            :semesters="semesters"
          />

          <FloatingLabelField
            label="Tingkat"
            :for="`${filterId}-grade`"
            class="w-fit min-w-28"
            floating
          >
            <Select v-model="gradeId">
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

        <div
          v-if="selected"
          class="flex flex-col gap-4"
        >
          <div class="rounded-lg border">
            <Tabs
              v-model="tab"
              class="border-b p-3"
            >
              <TabsList
                class="grid w-full"
                :class="kind === 'sumatif' ? 'grid-cols-3' : 'grid-cols-1'"
              >
                <template v-if="kind === 'sumatif'">
                  <TabsTrigger value="import">
                    <FileUp class="size-4" />
                    Impor Nilai
                  </TabsTrigger>
                  <TabsTrigger value="export">
                    <FileDown class="size-4" />
                    Ekspor Nilai
                  </TabsTrigger>
                </template>
                <TabsTrigger value="fill">
                  <FileOutput class="size-4" />
                  Isi Template RDM
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <RdmImportPanel
              v-if="tab === 'import' && kind === 'sumatif'"
              :key="selected.assignment.id"
              :open="true"
              :teaching-assignment-id="selected.assignment.id"
            />
            <ScoreSheetExportPanel
              v-else-if="tab === 'export' && kind === 'sumatif'"
              :key="selected.assignment.id"
              :teaching-assignment-id="selected.assignment.id"
            />
            <RdmFillPanel
              v-else
              :key="selected.assignment.id"
              :open="true"
              :teaching-assignment-id="selected.assignment.id"
              :kind="kind"
            />
          </div>
        </div>
        <p
          v-else
          class="text-muted-foreground py-12 text-center"
        >
          {{ hint }}
        </p>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
