<script setup lang="ts">
import type { AcceptableValue } from '@mts241alikhlash/ui/select'
import { useStudent } from '../composables/useStudent'
import { createAccountColumns } from '../components/columns'
import { DataTable, SearchInput } from '@mts241alikhlash/ui'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { watchDebounced } from '@vueuse/core'
import { Filter } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const { can } = useRoleGuard()

const tableColumns = computed(() =>
  createAccountColumns(
    {
      canUpdate: can('students.update'),
      canDelete: can('students.delete'),
      onToggleActive: async (student, isActive) => {
        try {
          await updateStudentCredentials(
            student.id,
            { isActive },
            student.user?.isActive,
          )
          toast.success(
            `Status akun berhasil diubah menjadi ${isActive ? 'Aktif' : 'Nonaktif'}`,
          )
          await fetchStudents()
        } catch (e: unknown) {
          notifyError(e, 'Gagal mengubah status akun siswa')
        }
      },
      onDelete: async (student, { closeAlert, setLoading }) => {
        setLoading(true)
        try {
          await deleteStudent(student.id)
          toast.success('Akun siswa berhasil dihapus')
          await fetchStudents()
          closeAlert()
        } catch (e: unknown) {
          notifyError(e, 'Gagal menghapus akun siswa')
        } finally {
          setLoading(false)
        }
      },
    },
    grades.value,
  ),
)

const {
  students,
  classrooms,
  grades,
  totalStudents,
  currentPage,
  pageSize,
  loading,
  filters,
  fetchStudents,
  fetchClassrooms,
  fetchGrades,
  deleteStudent,
  updateStudentCredentials,
  setPage,
  setPageSize,
  setSort,
  sort,
} = useStudent()

const isFilterDialogOpen = ref(false)

const activeFiltersCount = computed(() => {
  let count = 0
  if (filters.value.gradeId !== 'all') count++
  if (filters.value.classroomId !== 'all') count++
  return count
})

function resetAllFilters() {
  filters.value.gradeId = 'all'
  filters.value.classroomId = 'all'
}

function handleFilterChange(
  key: 'gradeId' | 'classroomId',
  value: AcceptableValue,
) {
  filters.value[key] = typeof value === 'string' ? value : 'all'
}

watch(
  () => filters.value.gradeId,
  async (newGradeId) => {
    filters.value.classroomId = 'all'
    currentPage.value = 1
    await fetchClassrooms(newGradeId === 'all' ? undefined : newGradeId)
    await fetchStudents()
  },
)

watch(
  () => filters.value.classroomId,
  () => {
    currentPage.value = 1
    void fetchStudents()
  },
)

watchDebounced(
  () => filters.value.keyword,
  () => {
    currentPage.value = 1
    void fetchStudents()
  },
  { debounce: 300 },
)

onMounted(async () => {
  sort.value = null
  await Promise.all([fetchStudents(), fetchClassrooms(), fetchGrades()])
  window.addEventListener('reload-student-account-data', () => {
    void fetchStudents()
  })
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex items-center gap-3">
          <CardTitle size="lg"> Akun Siswa </CardTitle>
        </div>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div class="mb-6">
          <div class="hidden lg:flex lg:flex-row lg:items-center gap-3">
            <Select
              :model-value="filters.gradeId"
              @update:model-value="handleFilterChange('gradeId', $event)"
            >
              <SelectTrigger
                class="w-full lg:w-fit lg:min-w-[145px] px-3! gap-2!"
              >
                <SelectValue placeholder="Pilih tingkat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all"> Semua Tingkat </SelectItem>
                <SelectItem
                  v-for="lvl in grades"
                  :key="lvl.id"
                  :value="lvl.id"
                >
                  {{ lvl.name }}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              :model-value="filters.classroomId"
              @update:model-value="handleFilterChange('classroomId', $event)"
            >
              <SelectTrigger
                class="w-full lg:w-fit lg:min-w-[140px] px-3! gap-2!"
              >
                <SelectValue placeholder="Pilih kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all"> Semua Kelas </SelectItem>
                <SelectItem
                  v-for="cls in classrooms"
                  :key="cls.id"
                  :value="cls.id"
                >
                  {{ cls.displayName }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="flex flex-col lg:hidden gap-3">
            <Button
              variant="outline"
              class="w-full relative justify-center"
              @click="isFilterDialogOpen = true"
            >
              <Filter class="size-4" />
              Filter Siswa
              <span
                v-if="activeFiltersCount > 0"
                class="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground"
              >
                {{ activeFiltersCount }}
              </span>
            </Button>
          </div>
        </div>

        <DataTable
          :columns="tableColumns"
          :data="students"
          :is-loading="loading"
          :total-items="totalStudents"
          :page="currentPage"
          :page-size="pageSize"
          :sort="sort"
          item-label="akun siswa"
          @update:page="setPage"
          @update:page-size="setPageSize"
          @update:sort="setSort"
        >
          <template #header-right>
            <SearchInput
              v-model="filters.keyword"
              label="Cari siswa"
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>

  <Dialog v-model:open="isFilterDialogOpen">
    <DialogContent class="sm:max-w-md flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle>Filter Akun Siswa</DialogTitle>
        <DialogDescription>
          Saring daftar akun siswa berdasarkan tingkat dan kelas.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-muted-foreground"
            >Tingkat</label
          >
          <Select
            :model-value="filters.gradeId"
            @update:model-value="handleFilterChange('gradeId', $event)"
          >
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Pilih tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all"> Semua Tingkat </SelectItem>
              <SelectItem
                v-for="lvl in grades"
                :key="lvl.id"
                :value="lvl.id"
              >
                {{ lvl.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-muted-foreground"
            >Kelas</label
          >
          <Select
            :model-value="filters.classroomId"
            @update:model-value="handleFilterChange('classroomId', $event)"
          >
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Pilih kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all"> Semua Kelas </SelectItem>
              <SelectItem
                v-for="cls in classrooms"
                :key="cls.id"
                :value="cls.id"
              >
                {{ cls.displayName }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </DialogBody>

      <DialogFooter standard>
        <Button
          variant="outline"
          size="sm"
          class="flex-1 sm:flex-none"
          @click="resetAllFilters"
        >
          Atur Ulang
        </Button>
        <Button
          size="sm"
          class="flex-1 sm:flex-none"
          @click="isFilterDialogOpen = false"
        >
          Tutup
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
