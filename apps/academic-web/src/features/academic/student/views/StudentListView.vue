<script setup lang="ts">
import type { AcceptableValue } from '@mts241alikhlash/ui/select'
import { createColumns } from '../components/columns'
import EditStudentIdentityDialog from '../components/EditStudentIdentityDialog.vue'
import { ImportPreviewDialog } from '@/features/academic/shared/import-preview'
import { studentImportColumns } from '../importPreviewColumns'
import { ImportExportDialog } from '@/features/academic/shared/import-export'
import { studentImportExportLabels } from '../importExportLabels'
import { DataTable, SearchInput } from '@mts241alikhlash/ui'
import { watchDebounced } from '@vueuse/core'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useStudent } from '../composables/useStudent'
import { useStudentImportExport } from '../composables/useStudentImportExport'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@mts241alikhlash/ui/dropdown-menu'
import { ArrowLeftRight, Plus, Filter } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const { can } = useRoleGuard()

const canImport = computed(
  () => can('students.create') && can('students.update'),
)
const router = useRouter()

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
const {
  students,
  classrooms,
  grades,
  loading,
  filters,
  totalStudents,
  currentPage,
  pageSize,
  fetchStudents,
  fetchClassrooms,
  fetchGrades,
  deleteStudent,
  setPage,
  setPageSize,
  setSort,
  sort,
} = useStudent()

const isBiodataOpen = ref(false)
const editingStudentId = ref('')

const tableColumns = computed(() =>
  createColumns(
    {
      onViewDetail: (student) => {
        void router.push(`/profile/STUDENT/${student.user.id}`)
      },
      onEdit: (student) => {
        editingStudentId.value = student.id
        isBiodataOpen.value = true
      },
      onDelete: async (student, { closeAlert, setLoading }) => {
        setLoading(true)
        try {
          await deleteStudent(student.id)
          toast.success('Siswa berhasil dihapus')
          await fetchStudents()
          closeAlert()
        } catch (e: unknown) {
          notifyError(e, 'Gagal menghapus data siswa')
        } finally {
          setLoading(false)
        }
      },
      showActions: can('students.update') || can('students.delete'),
      canUpdate: can('students.update'),
      canDelete: can('students.delete'),
    },
    grades.value,
  ),
)

const {
  isImportExportOpen,
  isImporting,
  isConflictDialogOpen,
  isResolvingConflicts,
  resolveProgress,
  conflictRows,
  downloadTemplate,
  exportData,
  handleFileUpload,
  handleResolveConflicts,
} = useStudentImportExport({
  students: students,
  classes: classrooms,
  onImportSuccess: () => {
    void fetchStudents()
  },
})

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
  { debounce: 400 },
)

onMounted(async () => {
  sort.value = null
  await Promise.all([fetchStudents(), fetchClassrooms(), fetchGrades()])
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div>
          <CardTitle size="lg"> Daftar Siswa </CardTitle>
        </div>
        <div class="flex items-center gap-2">
          <div class="hidden sm:flex items-center gap-2">
            <Button
              v-if="canImport"
              variant="outline"
              size="lg"
              class="bg-white"
              @click="isImportExportOpen = true"
            >
              <ArrowLeftRight class="size-4" />
              Import / Export
            </Button>
            <Button
              v-if="can('students.create')"
              size="lg"
              @click="router.push('/student/create')"
            >
              <Plus class="size-4" />
              Tambah Siswa
            </Button>
          </div>

          <div
            v-if="can('students.create')"
            class="flex sm:hidden"
          >
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button
                  size="sm"
                  class="px-3 gap-1"
                >
                  <Plus class="size-4" />
                  Tambah
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                class="w-48"
              >
                <DropdownMenuItem @click="router.push('/student/create')">
                  <Plus class="size-4 mr-2 text-muted-foreground" />
                  Tambah Siswa
                </DropdownMenuItem>
                <DropdownMenuItem
                  v-if="canImport"
                  @click="isImportExportOpen = true"
                >
                  <ArrowLeftRight class="size-4 mr-2 text-muted-foreground" />
                  Import / Export
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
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
                  {{ cls.code }}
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
          item-label="siswa"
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
        <DialogTitle>Filter Siswa</DialogTitle>
        <DialogDescription>
          Saring daftar siswa berdasarkan tingkat dan kelas.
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
                {{ cls.code }}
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

  <ImportExportDialog
    v-if="canImport"
    v-model:open="isImportExportOpen"
    :is-processing="isImporting"
    :labels="studentImportExportLabels"
    @download-template="downloadTemplate"
    @export-data="exportData"
    @import-data="handleFileUpload"
  />

  <ImportPreviewDialog
    v-model:open="isConflictDialogOpen"
    :rows="conflictRows"
    :columns="studentImportColumns"
    :loading="isResolvingConflicts"
    :progress="resolveProgress"
    @resolve="handleResolveConflicts"
  />

  <EditStudentIdentityDialog
    v-model:open="isBiodataOpen"
    :student-id="editingStudentId"
    :grades="grades"
    @reload="fetchStudents()"
  />
</template>
