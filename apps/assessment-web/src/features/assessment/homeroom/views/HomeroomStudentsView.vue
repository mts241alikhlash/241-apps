<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  ActionCell,
  BackButton,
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
import HomeroomBiodataSection from '../components/HomeroomBiodataSection.vue'
import { homeroomIdentityColumns } from '../components/homeroomTableColumns'
import { useHomeroomData } from '../composables/useHomeroomData'
import type { HomeroomStudentRow } from '../types'

const selectedStudentId = ref<string | null>(null)
const search = ref('')
const hr = useHomeroomData(selectedStudentId, {
  includeScores: false,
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

const selectedBiodata = computed(() =>
  hr.editing.value
    ? (hr.biodataMap.value.get(hr.editing.value.enrollmentId) ?? null)
    : null,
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

function formatBirth(row: HomeroomStudentRow): string {
  const bio = hr.biodataMap.value.get(row.enrollmentId)
  const rawDate = row.birthDate ?? bio?.birthDate
  const date = rawDate
    ? new Date(rawDate).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : null
  const place = (row.birthPlace ?? bio?.birthPlace)?.trim()
  const text = [place, date].filter(Boolean).join(', ')
  return text || '-'
}

function openStudent(enrollmentId: string) {
  setTimeout(() => {
    selectedStudentId.value = enrollmentId
  }, 0)
}

const columns: ColumnDef<HomeroomStudentRow>[] = [
  ...homeroomIdentityColumns('Nama Siswa'),
  {
    id: 'birth',
    header: 'Tempat, Tanggal Lahir',
    meta: { align: 'left', mobileLabel: 'Tempat, Tanggal Lahir' },
    cell: ({ row }) =>
      h('span', { class: 'normal-nums' }, formatBirth(row.original)),
  },
  {
    id: 'actions',
    header: 'Aksi',
    size: 72,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Lihat Detail',
        hideEdit: true,
        hideDelete: true,
        onView: () => openStudent(row.original.enrollmentId),
      }),
  },
]

useBreadcrumbs(() => [
  { title: 'Tugas Tambahan', href: '#' },
  { title: 'Wali Kelas', href: '#' },
  { title: 'Data Siswa', href: '/class-teacher/students' },
  ...(hr.editing.value
    ? [{ title: hr.editing.value.studentName ?? 'Detail Siswa', href: '#' }]
    : []),
])
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            v-if="hr.editing.value"
            label="Kembali ke Data Siswa"
            @click="selectedStudentId = null"
          />
          <CardTitle size="lg">
            {{
              hr.editing.value
                ? (hr.editing.value.studentName ?? 'Detail Siswa')
                : 'Data Siswa'
            }}
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <HomeroomBiodataSection
          v-if="hr.editing.value"
          :student="hr.editing.value"
          :student-nisn="hr.studentNisn.value"
          :biodata="selectedBiodata"
        />

        <DataTable
          v-else
          mobile="cards"
          :columns="columns"
          :data="filteredRows"
          :is-loading="hr.loading.value"
          item-label="siswa"
          hide-pagination
          :page-size="500"
          :row-clickable="() => true"
          @row-click="
            (row: HomeroomStudentRow) => (selectedStudentId = row.enrollmentId)
          "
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
  </div>
</template>
