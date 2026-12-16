<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Printer } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { useScopedClassrooms } from '@/features/lookup/classroom'
import { EVERY_CLASSROOM } from '@/features/lookup/teaching-assignment'
import { homeroomApi } from '../api/homeroomApi'
import { buildLeggerColumns, type LeggerRow } from '../components/leggerColumns'
import { homeroomKeys } from '../queryKeys'

const search = ref('')
const printing = ref(false)

const scope = useScopedClassrooms(
  'homeroom-legger-mine',
  async (semesterId) => {
    const res = await homeroomApi.getClassrooms(semesterId, { mineOnly: true })
    return res.data?.data ?? []
  },
  { autoSelectSingle: true },
)

watch(
  () => scope.classroomOptions.value,
  (list) => {
    if (
      (!scope.selectedClassroomId.value ||
        scope.selectedClassroomId.value === EVERY_CLASSROOM) &&
      list[0]
    ) {
      scope.selectedClassroomId.value = list[0].id
    }
  },
  { immediate: true },
)

const classroomId = computed(() =>
  scope.selectedClassroomId.value &&
  scope.selectedClassroomId.value !== EVERY_CLASSROOM
    ? scope.selectedClassroomId.value
    : null,
)

const semesterReady = computed(
  () => !scope.canSemesters.value || scope.selectedSemesterId.value !== '',
)

const leggerQuery = useQuery({
  queryKey: computed(() =>
    homeroomKeys.legger(
      classroomId.value ?? '',
      scope.selectedSemesterId.value,
    ),
  ),
  queryFn: async () => {
    const res = await homeroomApi.getLegger(
      classroomId.value ?? '',
      scope.selectedSemesterId.value || undefined,
    )
    return res.data.data
  },
  enabled: computed(() => classroomId.value !== null && semesterReady.value),
})

const subjects = computed(() => leggerQuery.data.value?.subjects ?? [])
const columns = computed(() => buildLeggerColumns(subjects.value))

const rows = computed<LeggerRow[]>(() =>
  (leggerQuery.data.value?.students ?? []).map((student, index) => ({
    ...student,
    no: index + 1,
  })),
)

const filteredRows = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return rows.value
  return rows.value.filter((row) =>
    `${row.studentName ?? ''} ${row.studentNis ?? ''}`
      .toLowerCase()
      .includes(keyword),
  )
})

const loading = computed(
  () => classroomId.value !== null && leggerQuery.isPending.value,
)

const emptyMessage = computed(() => {
  if (search.value.trim()) return 'Tidak ada siswa yang cocok dengan pencarian.'
  if (scope.classroomOptions.value.length === 0) {
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  }
  return 'Belum ada nilai untuk kelas ini.'
})

async function print() {
  if (!classroomId.value) return
  printing.value = true
  try {
    const res = await homeroomApi.downloadLeggerPdf(
      classroomId.value,
      scope.selectedSemesterId.value || undefined,
    )
    window.open(URL.createObjectURL(res.data), '_blank', 'noopener')
  } catch {
    toast.error('Gagal mencetak legger.')
  } finally {
    printing.value = false
  }
}

useBreadcrumbs(() => [
  { title: 'Tugas Tambahan', href: '#' },
  { title: 'Wali Kelas', href: '#' },
  { title: 'Legger', href: '/class-teacher/my-ledger' },
])
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Legger</CardTitle>
        <Button
          class="shrink-0"
          :disabled="rows.length === 0 || printing"
          @click="print"
        >
          <Printer />
          Cetak
        </Button>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="filteredRows"
          :is-loading="loading"
          :pinned-columns="{ left: ['no', 'name'] }"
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
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
