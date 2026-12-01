<script setup lang="ts">
import { computed, h, onMounted, ref, useId, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Plus } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { ActionCell, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  classroomApi,
  studentEnrollmentApi,
} from '@/features/academic/classroom'
import type {
  Classroom,
  StudentEnrollment,
} from '@/features/academic/classroom/types'
import { semesterApi } from '@/features/academic/semester'
import type { Semester } from '@/features/academic/semester/types/semester'
import {
  achievementApi,
  type Achievement,
  type CompetitionRef,
} from '../api/achievementApi'
import AchievementFormDialog from '../components/AchievementFormDialog.vue'

const filterId = useId()
const { can } = useRoleGuard()

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const items = ref<Achievement[]>([])
const enrollments = ref<StudentEnrollment[]>([])
const classrooms = ref<Classroom[]>([])
const fields = ref<CompetitionRef[]>([])
const levels = ref<CompetitionRef[]>([])
const loading = ref(false)
const formOpen = ref(false)
const active = ref<Achievement | null>(null)

const semesterLabel = (s: Semester) =>
  `${s.academicYear?.name ?? ''} ${s.type?.name === 'EVEN' ? 'Genap' : 'Ganjil'}`.trim()

const enrollmentOf = (row: Achievement) =>
  enrollments.value.find((e) => e.id === row.enrollmentId)
const studentName = (row: Achievement) =>
  enrollmentOf(row)?.student?.user?.profile?.name ?? '-'
const classroomCode = (row: Achievement) =>
  classrooms.value.find((c) => c.id === enrollmentOf(row)?.classroomId)?.code ??
  '-'

const semesterClassrooms = computed(() => {
  const yearId = semesters.value.find(
    (s) => s.id === semesterId.value,
  )?.academicYearId
  return classrooms.value
    .filter((c) => !yearId || c.academicYearId === yearId)
    .sort((a, b) => a.code.localeCompare(b.code, 'id', { numeric: true }))
})

async function load() {
  if (!semesterId.value) return
  loading.value = true
  try {
    const [achievements, enrolled] = await Promise.all([
      achievementApi.list(semesterId.value),
      studentEnrollmentApi.getEnrollments({
        semesterId: semesterId.value,
        limit: PAGINATION.REFERENCE_LIMIT,
      }),
    ])
    items.value = achievements.data.data
    enrollments.value = enrolled.data?.data ?? []
  } finally {
    loading.value = false
  }
}

function openForm(item: Achievement | null) {
  active.value = item
  formOpen.value = true
}

const text = (
  id: string,
  header: string,
  read: (row: Achievement) => string,
  align: 'left' | 'center' = 'center',
): ColumnDef<Achievement> => ({
  id,
  header,
  meta: { align, mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const columns = computed<ColumnDef<Achievement>[]>(() => [
  {
    id: 'student',
    header: 'Siswa',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => studentName(row.original),
  },
  text('classroom', 'Kelas', classroomCode),
  text('name', 'Prestasi', (row) => row.name, 'left'),
  text('field', 'Bidang', (row) => row.fieldName ?? '-'),
  text('level', 'Tingkat Lomba', (row) => row.levelName ?? '-'),
  text('rank', 'Peringkat', (row) => row.rank ?? '-'),
  text('date', 'Tanggal', (row) => row.achievedOn ?? '-'),
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        editLabel: 'Ubah',
        hideEdit: !can('achievements.update'),
        hideDelete: !can('achievements.delete'),
        deleteTitle: `Hapus ${row.original.name}?`,
        deleteDescription: 'Prestasi ini tidak akan dicetak lagi di rapor.',
        onEdit: () => openForm(row.original),
        onDelete: async ({
          closeAlert,
          setLoading,
        }: {
          closeAlert: () => void
          setLoading: (state: boolean) => void
        }) => {
          setLoading(true)
          try {
            await achievementApi.remove(row.original.id)
            toast.success('Prestasi dihapus.')
            closeAlert()
            await load()
          } finally {
            setLoading(false)
          }
        },
      }),
  },
])

watch(semesterId, () => void load())

onMounted(async () => {
  const [semesterRes, classroomRes, fieldRes, levelRes] = await Promise.all([
    semesterApi.getSemesters({ limit: PAGINATION.REFERENCE_LIMIT }),
    classroomApi.getClassrooms({ limit: PAGINATION.REFERENCE_LIMIT }),
    achievementApi.fields(),
    achievementApi.levels(),
  ])
  semesters.value = semesterRes.data?.data ?? []
  classrooms.value = classroomRes.data?.data ?? []
  fields.value = fieldRes.data?.data ?? []
  levels.value = levelRes.data?.data ?? []
  const current = semesters.value.find((s) => s.isActive) ?? semesters.value[0]
  if (current) semesterId.value = current.id
})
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
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="items"
          :is-loading="loading"
          item-label="prestasi"
          hide-pagination
        >
          <template #filters>
            <FloatingLabelField
              label="Semester"
              :for="`${filterId}-semester`"
              class="w-fit min-w-44"
              floating
            >
              <Select v-model="semesterId">
                <SelectTrigger
                  :id="`${filterId}-semester`"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="s in semesters"
                    :key="s.id"
                    :value="s.id"
                  >
                    {{ semesterLabel(s) }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
          </template>
          <template
            v-if="can('achievements.create')"
            #header-left
          >
            <Button @click="openForm(null)">
              <Plus />
              Tambah
            </Button>
          </template>
          <template #empty>
            <DataTableEmpty message="Belum ada prestasi." />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <AchievementFormDialog
      v-model:open="formOpen"
      :item="active"
      :semester-id="semesterId"
      :classrooms="semesterClassrooms"
      :fields="fields"
      :levels="levels"
      @saved="load"
    />
  </div>
</template>
