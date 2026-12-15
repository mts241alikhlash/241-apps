<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue'
import { ClipboardList, FileCheck2, Loader2, Lock, Send } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import type { AssessmentItem } from '@/features/assessment/assessment-item'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment'
import { useTeachingAssessment } from '../composables/useTeachingAssessment'
import TeachingSasTab from './TeachingSasTab.vue'
import TeachingSumatifTab from './TeachingSumatifTab.vue'
import {
  createTeachingAssessmentColumns,
  type StudentOverviewRow,
} from './teachingAssessmentColumns'

const props = defineProps<{
  assignment: TeachingAssignment
  sumatifItems: AssessmentItem[]
  sasItems: AssessmentItem[]
  loadingItems: boolean
}>()

const emit = defineEmits<{ refresh: [] }>()

const viewMode = ref<'overview' | 'sumatif' | 'sas'>('overview')
const search = ref('')

watch(
  () => props.assignment.id,
  () => {
    viewMode.value = 'overview'
    search.value = ''
  },
)

const state = useTeachingAssessment(toRef(props, 'assignment'))
const columns = createTeachingAssessmentColumns()

const rows = computed<StudentOverviewRow[]>(() => {
  const students = state.subjectData.value?.students ?? []
  const keyword = search.value.trim().toLowerCase()
  const filtered = keyword
    ? students.filter((s) =>
        `${s.studentName ?? ''} ${s.studentNis ?? ''}`
          .toLowerCase()
          .includes(keyword),
      )
    : students
  return filtered.map((student, index) => ({
    ...student,
    id: student.enrollmentId,
    no: index + 1,
  }))
})

async function handleRefresh() {
  emit('refresh')
  await state.invalidateScore()
}
</script>

<template>
  <TeachingSumatifTab
    v-if="viewMode === 'sumatif'"
    :teaching-assignment-id="assignment.id"
    :items="sumatifItems"
    :loading="loadingItems"
    :default-kktp="assignment.passingScore"
    show-back
    @back="viewMode = 'overview'"
    @refresh="handleRefresh"
  />

  <TeachingSasTab
    v-else-if="viewMode === 'sas'"
    :teaching-assignment-id="assignment.id"
    :items="sasItems"
    :loading="loadingItems"
    :default-kktp="assignment.passingScore"
    show-back
    @back="viewMode = 'overview'"
    @refresh="handleRefresh"
  />

  <Card
    v-else
    gap="none"
  >
    <CardHeader standard>
      <div class="flex min-w-0 items-center gap-2">
        <CardTitle size="md">Penilaian</CardTitle>
        <Badge
          v-if="state.submissionBadge.value"
          :variant="state.submissionBadge.value.variant"
        >
          <Lock
            v-if="state.isLocked.value"
            class="mr-1 size-3"
          />
          {{ state.submissionBadge.value.label }}
        </Badge>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button
          v-if="state.canSubmit.value"
          variant="outline"
          :disabled="state.isLocked.value || state.submitting.value"
          @click="state.submitScores"
        >
          <Loader2
            v-if="state.submitting.value"
            class="animate-spin"
          />
          <Send v-else />
          {{
            state.subjectData.value?.submission ? 'Kirim Ulang' : 'Kirim Nilai'
          }}
        </Button>
        <Button @click="viewMode = 'sumatif'">
          <ClipboardList />
          Sumatif
        </Button>
        <Button
          class="bg-success text-success-foreground hover:bg-success/90 focus-visible:bg-success/90"
          @click="viewMode = 'sas'"
        >
          <FileCheck2 />
          ASAS
        </Button>
      </div>
    </CardHeader>

    <CardContent variant="standard">
      <DataTable
        mobile="cards"
        :columns="columns"
        :data="rows"
        :is-loading="state.finalScoreQuery.isPending.value"
        item-label="siswa"
        hide-pagination
        :page-size="500"
      >
        <template #header-right>
          <SearchInput
            v-model="search"
            class="sm:w-48"
            label="Cari nama atau NIS"
          />
        </template>
        <template #mobile-toolbar>
          <SearchInput
            v-model="search"
            class="w-full"
            label="Cari nama atau NIS"
          />
        </template>
        <template #empty>
          <DataTableEmpty
            :message="
              search.trim()
                ? 'Tidak ada siswa yang cocok dengan pencarian.'
                : 'Belum ada siswa terdaftar.'
            "
          />
        </template>
      </DataTable>
    </CardContent>
  </Card>
</template>
