<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Filter } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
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
import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
  EVERY_SUBJECT,
} from '@/features/lookup/teaching-assignment'
import { reconcileFilter } from '@/features/lookup'
import {
  classroomApi,
  buildGradeFilterOptions,
  gradeIdOf,
} from '@/features/lookup/classroom'
import type { Classroom } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'
import { loadAssignments } from '@/features/lookup/teaching-assignment'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment'
import type { FilterOption } from '@mts241alikhlash/web-shared/types/filter.types'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { buildScoreColumns } from '../components/scoreColumns'
import { useScoreList } from '../composables/useScoreList'

const page = ref(1)
const pageSize = ref(10)
const semesterId = ref('')
const gradeId = ref<string>(EVERY_GRADE)
const classroomId = ref<string>(EVERY_CLASSROOM)
const subjectId = ref<string>(EVERY_SUBJECT)
const filterOpen = ref(false)
const assignments = ref<TeachingAssignment[]>([])
const classrooms = ref<Classroom[]>([])
const subjects = ref<{ id: string; name: string }[]>([])
const columns = buildScoreColumns()

const { scores, totalItems, loading, listError, refresh } = useScoreList(
  page,
  pageSize,
  { semesterId, gradeId, classroomId, subjectId },
)

const allowedClassroomIds = computed(
  () => new Set(assignments.value.map((a) => a.classroomId)),
)
const allowedSubjectIds = computed(
  () => new Set(assignments.value.map((a) => a.subjectId)),
)

const semesterClassrooms = computed(() =>
  classrooms.value.filter((c) => allowedClassroomIds.value.has(c.id)),
)

const gradeFilterOptions = computed<FilterOption[]>(() =>
  buildGradeFilterOptions(semesterClassrooms.value, allowedClassroomIds.value),
)

const classroomFilterOptions = computed<FilterOption[]>(() =>
  semesterClassrooms.value
    .filter(
      (c) => gradeId.value === EVERY_GRADE || gradeIdOf(c) === gradeId.value,
    )
    .map((c) => ({ value: c.id, label: c.code ?? '-' })),
)

const subjectFilterOptions = computed<FilterOption[]>(() => {
  const allowed = new Set(
    assignments.value
      .filter(
        (a) =>
          (gradeId.value === EVERY_GRADE ||
            gradeIdOf(classrooms.value.find((c) => c.id === a.classroomId)) ===
              gradeId.value) &&
          (classroomId.value === EVERY_CLASSROOM ||
            a.classroomId === classroomId.value),
      )
      .map((a) => a.subjectId),
  )
  return subjects.value
    .filter((s) => allowedSubjectIds.value.has(s.id) && allowed.has(s.id))
    .map((s) => ({ value: s.id, label: s.name }))
})

const hasGradeChoice = computed(() => gradeFilterOptions.value.length > 1)
const hasClassroomChoice = computed(
  () => classroomFilterOptions.value.length > 1,
)
const hasSubjectChoice = computed(() => subjectFilterOptions.value.length > 1)

const gradeModel = computed({
  get: () => gradeId.value,
  set: (value: string) => {
    gradeId.value = value || EVERY_GRADE
  },
})

const classroomModel = computed({
  get: () => classroomId.value,
  set: (value: string) => {
    classroomId.value = value || EVERY_CLASSROOM
  },
})

const subjectModel = computed({
  get: () => subjectId.value,
  set: (value: string) => {
    subjectId.value = value || EVERY_SUBJECT
  },
})

const activeFiltersCount = computed(
  () =>
    Number(Boolean(semesterId.value)) +
    Number(hasGradeChoice.value && gradeId.value !== EVERY_GRADE) +
    Number(hasClassroomChoice.value && classroomId.value !== EVERY_CLASSROOM) +
    Number(hasSubjectChoice.value && subjectId.value !== EVERY_SUBJECT),
)

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

function resetFilters() {
  if (hasGradeChoice.value) gradeId.value = EVERY_GRADE
  if (hasClassroomChoice.value) classroomId.value = EVERY_CLASSROOM
  if (hasSubjectChoice.value) subjectId.value = EVERY_SUBJECT
}

watch(
  gradeFilterOptions,
  (options) => reconcileFilter(gradeId, options, EVERY_GRADE),
  { immediate: true },
)
watch(
  classroomFilterOptions,
  (options) => reconcileFilter(classroomId, options, EVERY_CLASSROOM),
  { immediate: true },
)
watch(
  subjectFilterOptions,
  (options) => reconcileFilter(subjectId, options, EVERY_SUBJECT),
  { immediate: true },
)

watch([semesterId, gradeId, classroomId, subjectId], () => {
  page.value = 1
})

async function loadFilterOptions() {
  if (!semesterId.value) {
    assignments.value = []
    classrooms.value = []
    subjects.value = []
    return
  }
  const [{ rows }, classroomRes, subjectRes] = await Promise.all([
    loadAssignments({
      semesterId: semesterId.value,
      limit: PAGINATION.REFERENCE_LIMIT,
    }),
    classroomApi.getClassrooms({ limit: PAGINATION.REFERENCE_LIMIT }),
    subjectApi.getSubjects({ limit: PAGINATION.REFERENCE_LIMIT }),
  ])
  assignments.value = rows
  classrooms.value = classroomRes.data?.data ?? []
  subjects.value = subjectRes.data?.data ?? []
}

watch(semesterId, () => void loadFilterOptions())
onMounted(() => void loadFilterOptions())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle class="font-semibold">Nilai Ujian</CardTitle>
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
          :data="scores"
          :page="page"
          :page-size="pageSize"
          :total-items="totalItems"
          :is-loading="loading"
          item-label="nilai"
          @update:page="page = $event"
          @update:page-size="changePageSize"
        >
          <template #filters>
            <AcademicPeriodFilter v-model:semester-id="semesterId" />

            <FloatingLabelField
              v-if="hasGradeChoice"
              label="Tingkat"
              floating
              class="w-fit min-w-28"
            >
              <Select v-model="gradeModel">
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Semua tingkat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="EVERY_GRADE"> Semua </SelectItem>
                  <SelectItem
                    v-for="g in gradeFilterOptions"
                    :key="g.value"
                    :value="g.value"
                  >
                    {{ g.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>

            <FloatingLabelField
              v-if="hasClassroomChoice"
              label="Kelas"
              floating
              class="w-fit min-w-28"
            >
              <Select v-model="classroomModel">
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Semua kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="EVERY_CLASSROOM"> Semua </SelectItem>
                  <SelectItem
                    v-for="c in classroomFilterOptions"
                    :key="c.value"
                    :value="c.value"
                  >
                    {{ c.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>

            <FloatingLabelField
              v-if="hasSubjectChoice"
              label="Mata Pelajaran"
              floating
              class="w-fit min-w-44"
            >
              <Select v-model="subjectModel">
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Semua mapel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="EVERY_SUBJECT"> Semua </SelectItem>
                  <SelectItem
                    v-for="sub in subjectFilterOptions"
                    :key="sub.value"
                    :value="sub.value"
                  >
                    {{ sub.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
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
            <DataTableEmpty
              message="Belum ada nilai ujian yang terkirim untuk filter ini."
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <Dialog v-model:open="filterOpen">
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>Filter Nilai Ujian</DialogTitle>
          <DialogDescription>
            Pilih tahun ajaran, semester, tingkat, kelas, dan mata pelajaran
            untuk menampilkan nilai ujian.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-4">
          <AcademicPeriodFilter
            v-model:semester-id="semesterId"
            full-width
          />

          <FloatingLabelField
            v-if="hasGradeChoice"
            label="Tingkat"
            floating
          >
            <Select v-model="gradeModel">
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Semua tingkat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="EVERY_GRADE"> Semua </SelectItem>
                <SelectItem
                  v-for="g in gradeFilterOptions"
                  :key="g.value"
                  :value="g.value"
                >
                  {{ g.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            v-if="hasClassroomChoice"
            label="Kelas"
            floating
          >
            <Select v-model="classroomModel">
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Semua kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="EVERY_CLASSROOM"> Semua </SelectItem>
                <SelectItem
                  v-for="c in classroomFilterOptions"
                  :key="c.value"
                  :value="c.value"
                >
                  {{ c.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            v-if="hasSubjectChoice"
            label="Mata Pelajaran"
            floating
          >
            <Select v-model="subjectModel">
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Semua mapel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="EVERY_SUBJECT"> Semua </SelectItem>
                <SelectItem
                  v-for="sub in subjectFilterOptions"
                  :key="sub.value"
                  :value="sub.value"
                >
                  {{ sub.label }}
                </SelectItem>
              </SelectContent>
            </Select>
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
