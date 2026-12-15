<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Printer } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@mts241alikhlash/ui/dropdown-menu'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import {
  buildPrintRaporColumns,
  CLASS_PRINT_ITEMS,
} from '@/features/assessment/rapor/components/printRaporColumns'
import { usePrintRapor } from '@/features/assessment/rapor/composables/usePrintRapor'

const state = usePrintRapor({ mineOnly: true })
const search = ref('')

watch(
  () => state.classroomOptions.value,
  (list) => {
    if (!state.classroomId.value && list[0]) {
      state.selectedClassroomId.value = list[0].id
    }
  },
  { immediate: true },
)

const filteredRows = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return state.studentRows.value
  return state.studentRows.value.filter((row) =>
    `${row.studentName ?? ''} ${row.studentNis ?? ''} ${row.studentNisn ?? ''}`
      .toLowerCase()
      .includes(keyword),
  )
})

const studentColumns = buildPrintRaporColumns((enrollmentId, part) => {
  void state.printStudent(enrollmentId, part)
})

useBreadcrumbs(() => [
  { title: 'Tugas Tambahan', href: '#' },
  { title: 'Wali Kelas', href: '#' },
  { title: 'Rapor Siswa', href: '/class-teacher/report-card' },
])
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Rapor Siswa</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              class="shrink-0"
              :disabled="
                !state.classroomId.value ||
                state.studentRows.value.length === 0 ||
                state.printing.value
              "
            >
              <Printer />
              Cetak
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              v-for="item in CLASS_PRINT_ITEMS"
              :key="item.part"
              @click="state.printClass(item.part)"
            >
              <Printer class="mr-2 size-4 text-muted-foreground" />
              {{ item.label }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <DataTable
          mobile="cards"
          :columns="studentColumns"
          :data="filteredRows"
          :is-loading="state.loading.value"
          item-label="siswa"
          hide-pagination
          :page-size="500"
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
                  : state.emptyMessage.value
              "
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
