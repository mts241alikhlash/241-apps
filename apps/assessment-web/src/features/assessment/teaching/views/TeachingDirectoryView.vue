<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import { BookOpen } from '@lucide/vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { useSemestersQuery } from '@/features/lookup/semester'
import { teachingAssignmentApi } from '@/features/lookup/teaching-assignment'
import TeachingDirectoryFilters from '../components/TeachingDirectoryFilters.vue'
import TeachingDirectoryGroupCard from '../components/TeachingDirectoryGroupCard.vue'
import {
  classroomLabel,
  gradeLevelOf,
  groupTeachingAssignmentsBySubject,
  teacherNameOf,
} from '../logic/groupTeachingAssignments'
import { teachingQueryKeys } from '../queryKeys'

const ALL_GRADES = 'ALL'
const ALL_TEACHERS = 'ALL'

const router = useRouter()
const semestersQuery = useSemestersQuery()
const selectedSemesterId = ref<string>('')
const searchQuery = ref('')
const selectedGrade = ref<string>(ALL_GRADES)
const selectedTeacher = ref<string>(ALL_TEACHERS)

watch(
  () => semestersQuery.data.value,
  (list) => {
    if (!list?.length || selectedSemesterId.value) return
    const active = list.find((s) => s.isActive) ?? list[0]
    if (active) selectedSemesterId.value = active.id
  },
  { immediate: true },
)

const assignmentsQuery = useQuery({
  queryKey: computed(() =>
    teachingQueryKeys.directory(selectedSemesterId.value || null),
  ),
  queryFn: async () => {
    const res = await teachingAssignmentApi.getTeachingAssignments({
      limit: PAGINATION.REFERENCE_LIMIT,
      ...(selectedSemesterId.value
        ? { semesterId: selectedSemesterId.value }
        : {}),
    })
    return res.data?.data ?? []
  },
  enabled: computed(
    () => !semestersQuery.isPending.value || Boolean(selectedSemesterId.value),
  ),
})

const allAssignments = computed(() => assignmentsQuery.data.value ?? [])

const gradeLevels = computed(() => {
  const levels = new Set<number>()
  for (const item of allAssignments.value) {
    const level = gradeLevelOf(item)
    if (level < Number.MAX_SAFE_INTEGER) levels.add(level)
  }
  return Array.from(levels).sort((a, b) => a - b)
})

const teacherOptions = computed(() => {
  const map = new Map<string, string>()
  for (const item of allAssignments.value) {
    const name = teacherNameOf(item)
    if (name !== '-') map.set(item.employeeId, name)
  }
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'id'))
})

const filteredGroups = computed(() => {
  const keyword = searchQuery.value.trim().toLowerCase()
  const filtered = allAssignments.value.filter((item) => {
    if (
      selectedGrade.value !== ALL_GRADES &&
      String(gradeLevelOf(item)) !== selectedGrade.value
    ) {
      return false
    }
    if (
      selectedTeacher.value !== ALL_TEACHERS &&
      item.employeeId !== selectedTeacher.value
    ) {
      return false
    }
    if (!keyword) return true
    const haystack = [
      item.subject?.name ?? '',
      item.subject?.code ?? '',
      classroomLabel(item),
      teacherNameOf(item),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(keyword)
  })
  return groupTeachingAssignmentsBySubject(filtered)
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Semua Pengampu</CardTitle>
        <Badge variant="secondary">
          {{ allAssignments.length }} kelas mengajar
        </Badge>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <TeachingDirectoryFilters
          v-model:semester-id="selectedSemesterId"
          v-model:teacher="selectedTeacher"
          v-model:grade="selectedGrade"
          v-model:search="searchQuery"
          :semesters="semestersQuery.data.value ?? []"
          :teacher-options="teacherOptions"
          :grade-levels="gradeLevels"
          :all-grades-value="ALL_GRADES"
          :all-teachers-value="ALL_TEACHERS"
        />

        <div
          v-if="assignmentsQuery.isPending.value"
          class="grid gap-4 md:grid-cols-2"
        >
          <Skeleton
            v-for="n in 4"
            :key="n"
            class="h-40 w-full rounded-lg"
          />
        </div>

        <Empty v-else-if="filteredGroups.length === 0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen class="size-4" />
            </EmptyMedia>
            <EmptyTitle>Belum ada penugasan mengajar</EmptyTitle>
            <EmptyDescription>
              Tidak ditemukan kelas mengajar yang cocok dengan filter saat ini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>

        <div
          v-else
          class="space-y-4"
        >
          <TeachingDirectoryGroupCard
            v-for="group in filteredGroups"
            :key="group.subjectId"
            :group="group"
            @select="(id) => router.push(`/teaching/${id}`)"
          />
        </div>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
