<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { Loader2, Save } from '@lucide/vue'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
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
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { toast } from 'vue-sonner'
import { homeroomApi } from '../api/homeroomApi'
import {
  createHomeroomAttendanceColumns,
  type HomeroomAttendanceField,
} from '../components/homeroomTableColumns'
import { useHomeroomData } from '../composables/useHomeroomData'
import { homeroomKeys } from '../queryKeys'
import { toHomeroomStudentInput, type HomeroomStudentRow } from '../types'

const { can } = useRoleGuard()
const queryClient = useQueryClient()
const selectedStudentId = ref<string | null>(null)
const search = ref('')
const draft = ref<Record<string, Record<HomeroomAttendanceField, number>>>({})

const hr = useHomeroomData(selectedStudentId, {
  includeScores: false,
  includeIdentity: false,
  mineOnly: true,
})
const canEdit = computed(
  () =>
    can('homeroom-records.manage', 'homeroom-records.manage-all') &&
    !hr.isLocked.value,
)

watch(
  () => hr.classroomOptions.value,
  (list) => {
    if (!hr.classroomId.value && list[0]) {
      hr.selectedClassroomId.value = list[0].id
    }
  },
  { immediate: true },
)

watch(
  () => hr.rows.value,
  () => {
    draft.value = {}
  },
)

const isDirty = computed(() => Object.keys(draft.value).length > 0)

function readValue(
  row: HomeroomStudentRow,
  field: HomeroomAttendanceField,
): number {
  return draft.value[row.enrollmentId]?.[field] ?? row[field] ?? 0
}

function updateField(
  row: HomeroomStudentRow,
  field: HomeroomAttendanceField,
  raw: string | number,
) {
  const parsed = Number(raw)
  const nextVal = Number.isNaN(parsed) || parsed < 0 ? 0 : Math.floor(parsed)
  const current = draft.value[row.enrollmentId] ?? {
    sickDays: row.sickDays ?? 0,
    excusedDays: row.excusedDays ?? 0,
    absentDays: row.absentDays ?? 0,
  }
  draft.value = {
    ...draft.value,
    [row.enrollmentId]: { ...current, [field]: nextVal },
  }
}

const filteredRows = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return hr.rows.value
  return hr.rows.value.filter((row) =>
    `${row.studentName ?? ''} ${row.studentNis ?? ''} ${row.studentNisn ?? ''}`
      .toLowerCase()
      .includes(keyword),
  )
})

const columns = createHomeroomAttendanceColumns({
  canEdit: () => canEdit.value,
  readValue,
  onUpdate: updateField,
})

const saveMutation = useMutation({
  mutationFn: async () => {
    const classroomId = hr.classroomId.value
    if (!classroomId) return
    const inputs = hr.rows.value
      .filter((row) => Boolean(draft.value[row.enrollmentId]))
      .map((row) =>
        toHomeroomStudentInput({
          ...row,
          ...draft.value[row.enrollmentId],
        }),
      )
    if (inputs.length === 0) return
    await homeroomApi.saveData(
      classroomId,
      inputs,
      hr.selectedSemesterId.value || undefined,
    )
  },
  onSuccess: async () => {
    toast.success('Absen siswa berhasil disimpan.')
    draft.value = {}
    await queryClient.invalidateQueries({ queryKey: homeroomKeys.all })
  },
  onError: (err) => notifyError(err, 'Gagal menyimpan absen siswa.'),
})

useBreadcrumbs(() => [
  { title: 'Tugas Tambahan', href: '#' },
  { title: 'Wali Kelas', href: '#' },
  { title: 'Absen Siswa', href: '/class-teacher/attendance' },
])
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Absen Siswa</CardTitle>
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

      <CardFooter v-if="canEdit && hr.rows.value.length > 0">
        <Button
          :disabled="saveMutation.isPending.value || !isDirty"
          @click="saveMutation.mutate()"
        >
          <Loader2
            v-if="saveMutation.isPending.value"
            class="animate-spin"
          />
          <Save v-else />
          Simpan
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>
  </div>
</template>
