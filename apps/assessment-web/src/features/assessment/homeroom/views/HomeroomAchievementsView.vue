<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  ActionCell,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import HomeroomAchievementsDialog from '../components/HomeroomAchievementsDialog.vue'
import { homeroomIdentityColumns } from '../components/homeroomTableColumns'
import { useHomeroomData } from '../composables/useHomeroomData'
import type { HomeroomStudentRow } from '../types'

const selectedStudentId = ref<string | null>(null)
const search = ref('')
const dialogOpen = ref(false)
const dialogStudent = ref<HomeroomStudentRow | null>(null)

const hr = useHomeroomData(selectedStudentId, {
  includeScores: false,
  includeIdentity: false,
  mineOnly: true,
})

watch(
  () => hr.classroomOptions.value,
  (list) => {
    if (!hr.classroomId.value && list[0]) {
      hr.selectedClassroomId.value = list[0].id
    }
  },
  { immediate: true },
)

const filteredRows = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return hr.rows.value
  return hr.rows.value.filter((row) =>
    `${row.studentName ?? ''} ${row.studentNis ?? ''} ${row.studentNisn ?? ''}`
      .toLowerCase()
      .includes(keyword),
  )
})

function openDialog(student: HomeroomStudentRow) {
  setTimeout(() => {
    dialogStudent.value = student
    dialogOpen.value = true
  }, 0)
}

const columns: ColumnDef<HomeroomStudentRow>[] = [
  ...homeroomIdentityColumns(),
  {
    id: 'achievementCount',
    header: 'Prestasi',
    size: 112,
    meta: { align: 'center', mobileLabel: 'Prestasi' },
    cell: ({ row }) => {
      const count = row.original.achievements?.length ?? 0
      return h(
        'span',
        { class: 'normal-nums' },
        count === 0 ? '-' : `${count} prestasi`,
      )
    },
  },
  {
    id: 'actions',
    header: 'Aksi',
    size: 72,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Lihat Prestasi',
        hideEdit: true,
        hideDelete: true,
        onView: () => openDialog(row.original),
      }),
  },
]

useBreadcrumbs(() => [
  { title: 'Tugas Tambahan', href: '#' },
  { title: 'Wali Kelas', href: '#' },
  { title: 'Prestasi', href: '/class-teacher/achievements' },
])
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Prestasi</CardTitle>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="filteredRows"
          :is-loading="hr.loading.value"
          item-label="siswa"
          hide-pagination
          :page-size="500"
          :row-clickable="() => true"
          @row-click="openDialog"
        >
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari nama, NIS, NISN"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              class="w-full"
              label="Cari nama, NIS, NISN"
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
      <CardFooter plain />
    </Card>

    <HomeroomAchievementsDialog
      v-model:open="dialogOpen"
      :student="dialogStudent"
    />
  </div>
</template>
