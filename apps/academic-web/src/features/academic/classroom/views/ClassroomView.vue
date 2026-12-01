<script setup lang="ts">
import type { AcceptableValue } from '@mts241alikhlash/ui/select'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Classroom } from '../types'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Button } from '@mts241alikhlash/ui/button'
import { Plus } from '@lucide/vue'
import { DataTable, ServiceUnavailable, SearchInput } from '@mts241alikhlash/ui'
import { createClassroomColumns } from '../components/columns'
import ClassroomFormDialog from '../components/ClassroomFormDialog.vue'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { useClassroomList } from '../composables/useClassroomList'
import { watchDebounced } from '@vueuse/core'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'

const router = useRouter()

const {
  classrooms,
  academicYears,
  totalClassrooms,
  loading,
  outage,
  currentFilters,
  fetchClassrooms,
  fetchAcademicYears,
  fetchSemesters,
  deleteClassroom,
} = useClassroomList()
const searchKeyword = ref(currentFilters.value.search ?? '')

watchDebounced(
  searchKeyword,
  (val) => {
    void fetchClassrooms({
      search: val.trim() || '',
      page: 1,
    })
  },
  { debounce: 500 },
)

const selectedAcademicYearId = ref('')

function onAcademicYearChange(value: AcceptableValue) {
  const academicYearId = typeof value === 'string' ? value : ''
  selectedAcademicYearId.value = academicYearId
  void fetchClassrooms({ academicYearId: academicYearId || undefined, page: 1 })
}

const isAddModalOpen = ref(false)
const { can } = useRoleGuard()

const tableColumns = createClassroomColumns({
  showActions: can('classrooms.update') || can('classrooms.delete'),
  canUpdate: can('classrooms.update'),
  canDelete: can('classrooms.delete'),
  onManageSupervisor: (item: Classroom) => {
    void router.push({ name: 'classroom-manage', params: { id: item.id } })
  },
  onDelete: async (item: Classroom, { closeAlert, setLoading }) => {
    setLoading(true)
    const result = await deleteClassroom(item.id)
    if (result.success) {
      await fetchClassrooms()
      closeAlert()
    }
    setLoading(false)
  },
})

onMounted(async () => {
  await fetchSemesters()
  await Promise.all([fetchClassrooms(), fetchAcademicYears()])
  selectedAcademicYearId.value =
    currentFilters.value.academicYearId ??
    academicYears.value.find((y) => y.isActive)?.id ??
    ''
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg"> Kelas </CardTitle>
        <Button
          v-if="can('classrooms.create')"
          @click="isAddModalOpen = true"
        >
          <Plus class="size-4" />
          Tambah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <ServiceUnavailable
          v-if="outage"
          :message="outage"
          subject="Daftar kelas"
          :is-retrying="loading"
          :retry="() => fetchClassrooms()"
        />

        <DataTable
          :columns="tableColumns"
          :data="classrooms"
          :total-items="totalClassrooms"
          :page="currentFilters.page"
          :is-loading="loading"
          item-label="kelas"
          @update:page="(page) => fetchClassrooms({ page })"
          @update:page-size="(limit) => fetchClassrooms({ limit, page: 1 })"
        >
          <template #filters>
            <Select
              :model-value="selectedAcademicYearId"
              @update:model-value="onAcademicYearChange"
            >
              <SelectTrigger class="w-[150px]">
                <SelectValue placeholder="Tahun Ajaran" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="year in academicYears"
                  :key="year.id"
                  :value="year.id"
                >
                  {{ year.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </template>
          <template #header-right>
            <SearchInput
              v-model="searchKeyword"
              label="Cari kelas"
            />
          </template>
        </DataTable>

        <ClassroomFormDialog
          v-if="can('classrooms.create') && isAddModalOpen"
          v-model:open="isAddModalOpen"
          :academic-years="academicYears"
          @save-success="fetchClassrooms"
        />
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
