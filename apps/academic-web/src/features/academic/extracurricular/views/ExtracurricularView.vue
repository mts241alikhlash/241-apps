<script setup lang="ts">
import { computed, h, onMounted, ref, useId, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Plus, Users } from '@lucide/vue'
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
import { classroomApi } from '@/features/academic/classroom'
import type { Classroom } from '@/features/academic/classroom/types'
import { semesterApi } from '@/features/academic/semester'
import type { Semester } from '@/features/academic/semester/types/semester'
import {
  employeeRosterApi,
  type EmployeeRosterRef,
} from '@/features/academic/shared/roster/rosterApi'
import {
  DAY_LABELS,
  extracurricularApi,
  type Extracurricular,
} from '../api/extracurricularApi'
import ExtracurricularFormDialog from '../components/ExtracurricularFormDialog.vue'
import ExtracurricularMembersDialog from '../components/ExtracurricularMembersDialog.vue'

const filterId = useId()
const { can } = useRoleGuard()
const canManage = computed(() => can('extracurriculars.manage'))

const semesters = ref<Semester[]>([])
const semesterId = ref('')
const items = ref<Extracurricular[]>([])
const employees = ref<EmployeeRosterRef[]>([])
const classrooms = ref<Classroom[]>([])
const loading = ref(false)
const formOpen = ref(false)
const membersOpen = ref(false)
const active = ref<Extracurricular | null>(null)

const semesterLabel = (s: Semester) =>
  `${s.academicYear?.name ?? ''} ${s.type?.name === 'EVEN' ? 'Genap' : 'Ganjil'}`.trim()

const employeeName = (employeeId: string | null) =>
  employeeId
    ? (employees.value.find((e) => e.id === employeeId)?.user?.profile?.name ??
      '-')
    : '-'

const scheduleText = (item: Extracurricular) =>
  item.schedules.length === 0
    ? '-'
    : item.schedules
        .map((s) => `${DAY_LABELS[s.dayOfWeek]} ${s.startTime}–${s.endTime}`)
        .join(', ')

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
    items.value = (await extracurricularApi.list(semesterId.value)).data.data
  } finally {
    loading.value = false
  }
}

function openForm(item: Extracurricular | null) {
  active.value = item
  formOpen.value = true
}

function openMembers(item: Extracurricular) {
  active.value = item
  membersOpen.value = true
}

const columns = computed<ColumnDef<Extracurricular>[]>(() => [
  {
    id: 'name',
    header: 'Ekstrakurikuler',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'supervisor',
    header: 'Pembina',
    meta: {
      align: 'left',
      mobileLabel: 'Pembina',
      mobileValue: (row: Extracurricular) =>
        employeeName(row.supervisorEmployeeId),
    },
    cell: ({ row }) => employeeName(row.original.supervisorEmployeeId),
  },
  {
    id: 'schedule',
    header: 'Jadwal Latihan',
    meta: {
      align: 'left',
      mobileLabel: 'Jadwal',
      mobileValue: (row: Extracurricular) => scheduleText(row),
    },
    cell: ({ row }) => scheduleText(row.original),
  },
  {
    id: 'members',
    header: 'Jumlah Anggota',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Anggota',
      mobileValue: (row: Extracurricular) => `${row.memberCount} siswa`,
    },
    cell: ({ row }) => `${row.original.memberCount} siswa`,
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        editLabel: 'Ubah',
        hideEdit: !canManage.value,
        hideDelete: !canManage.value,
        deleteTitle: `Hapus ${row.original.name}?`,
        deleteDescription:
          'Ekstrakurikuler dan daftar anggotanya akan dihapus.',
        items: canManage.value
          ? [
              {
                label: 'Anggota',
                icon: Users,
                onClick: () => openMembers(row.original),
              },
            ]
          : [],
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
            await extracurricularApi.remove(row.original.id)
            toast.success('Ekstrakurikuler dihapus.')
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
  const [semesterRes, employeeRes, classroomRes] = await Promise.all([
    semesterApi.getSemesters({ limit: PAGINATION.REFERENCE_LIMIT }),
    employeeRosterApi.getEmployees({ limit: PAGINATION.REFERENCE_LIMIT }),
    classroomApi.getClassrooms({ limit: PAGINATION.REFERENCE_LIMIT }),
  ])
  semesters.value = semesterRes.data?.data ?? []
  employees.value = (employeeRes.data?.data ?? []).sort((a, b) =>
    (a.user?.profile?.name ?? '').localeCompare(
      b.user?.profile?.name ?? '',
      'id',
    ),
  )
  classrooms.value = classroomRes.data?.data ?? []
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
        <CardTitle size="lg">Ekstrakurikuler</CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="items"
          :is-loading="loading"
          item-label="ekstrakurikuler"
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
            v-if="canManage"
            #header-left
          >
            <Button @click="openForm(null)">
              <Plus />
              Tambah
            </Button>
          </template>
          <template #empty>
            <DataTableEmpty message="Belum ada ekstrakurikuler." />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <ExtracurricularFormDialog
      v-model:open="formOpen"
      :item="active"
      :employees="employees"
      @saved="load"
    />
    <ExtracurricularMembersDialog
      v-model:open="membersOpen"
      :item="active"
      :semester-id="semesterId"
      :classrooms="semesterClassrooms"
      @saved="load"
    />
  </div>
</template>
