<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, onMounted, ref, toRaw, watch } from 'vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import type { AcceptableValue } from '@mts241alikhlash/ui/select'
import { classroomApi } from '@/features/lookup/classroom'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { subjectApi } from '@/features/lookup/subject'
import { raporFormatApi } from '../api/raporFormatApi'
import {
  RAPOR_GROUPS,
  buildLayoutRows,
  moveRow,
  setRowGroup,
  toLayoutPayload,
  type LayoutRow,
  type RaporGroupCode,
} from '../layout/layoutRows'

interface GradeOption {
  id: string
  name: string
}

const grades = ref<GradeOption[]>([])
const gradeId = ref('')
const subjects = ref<{ id: string; name: string }[]>([])
const rows = ref<LayoutRow[]>([])
const draftRows = ref<LayoutRow[] | null>(null)
const editing = ref(false)
const error = ref<string | null>(null)
const saved = ref(false)
const saving = ref(false)

const gradeModel = computed({
  get: () => gradeId.value,
  set: (value: string) => {
    gradeId.value = value
  },
})

async function loadOptions() {
  try {
    const [classrooms, subjectList] = await Promise.all([
      classroomApi.getClassrooms({ limit: 200 }),
      subjectApi.getSubjects({ limit: PAGINATION.REFERENCE_LIMIT }),
    ])
    const byId = new Map<string, GradeOption>()
    for (const classroom of classrooms.data.data) {
      if (!byId.has(classroom.gradeId)) {
        byId.set(classroom.gradeId, {
          id: classroom.gradeId,
          name: classroom.grade?.name ?? classroom.gradeId,
        })
      }
    }
    grades.value = [...byId.values()]
    subjects.value = subjectList.data.data
  } catch {
    error.value = 'Daftar kelas dan mata pelajaran tidak dapat dimuat.'
  }
}

async function loadLayout(id: string) {
  rows.value = []
  editing.value = false
  draftRows.value = null
  saved.value = false
  if (!id) return
  try {
    const res = await raporFormatApi.getLayout(id)
    rows.value = buildLayoutRows(subjects.value, res.data.data.entries)
  } catch {
    error.value = 'Susunan Bidang Kajian tidak dapat dimuat.'
  }
}

function startEdit() {
  draftRows.value = structuredClone(toRaw(rows.value))
  editing.value = true
  saved.value = false
  error.value = null
}

function cancelEdit() {
  if (draftRows.value) rows.value = draftRows.value
  draftRows.value = null
  editing.value = false
}

async function save() {
  saving.value = true
  error.value = null
  saved.value = false
  try {
    await raporFormatApi.saveLayout(gradeId.value, toLayoutPayload(rows.value))
    draftRows.value = null
    editing.value = false
    saved.value = true
  } catch {
    error.value = 'Susunan gagal disimpan. Coba lagi.'
  } finally {
    saving.value = false
  }
}

function changeGroup(index: number, value: string) {
  const group = RAPOR_GROUPS.find((item) => item.code === value)
  if (group) rows.value = setRowGroup(rows.value, index, group.code)
}

function groupLabel(code: RaporGroupCode): string {
  return RAPOR_GROUPS.find((item) => item.code === code)?.label ?? '-'
}

function updateParent(index: number, value: string) {
  rows.value = rows.value.map((row, position) =>
    position === index ? { ...row, parentLabel: value } : row,
  )
}

const layoutColumns = computed<ColumnDef<LayoutRow>[]>(() => {
  const columns: ColumnDef<LayoutRow>[] = [
    {
      accessorKey: 'name',
      header: 'Mata Pelajaran',
      meta: { align: 'left', strong: true },
      cell: ({ row }) => row.original.name,
    },
    {
      id: 'group',
      header: 'Bidang Kajian',
      meta: {
        align: 'left',
        mobileLabel: 'Bidang Kajian',
        mobileValue: (row: LayoutRow) => groupLabel(row.groupCode),
      },
      cell: ({ row }) =>
        editing.value
          ? h(
              Select,
              {
                modelValue: row.original.groupCode,
                'onUpdate:modelValue': (value: AcceptableValue) => {
                  if (typeof value === 'string') {
                    changeGroup(row.index, value)
                  }
                },
              },
              () => [
                h(
                  SelectTrigger,
                  {
                    class: 'w-full',
                    'aria-label': `Bidang Kajian ${row.original.name}`,
                  },
                  () =>
                    h(SelectValue, null, () =>
                      groupLabel(row.original.groupCode),
                    ),
                ),
                h(SelectContent, null, () =>
                  RAPOR_GROUPS.map((group) =>
                    h(
                      SelectItem,
                      { key: group.code, value: group.code },
                      () => group.label,
                    ),
                  ),
                ),
              ],
            )
          : groupLabel(row.original.groupCode),
    },
    {
      id: 'parentLabel',
      header: 'Induk (opsional)',
      meta: {
        align: 'left',
        mobileLabel: 'Induk (opsional)',
        mobileValue: (row: LayoutRow) => row.parentLabel || '-',
      },
      cell: ({ row }) =>
        editing.value
          ? h(Input, {
              modelValue: row.original.parentLabel,
              'onUpdate:modelValue': (value: string | number) =>
                updateParent(row.index, String(value ?? '')),
              maxlength: 120,
              'aria-label': `Induk ${row.original.name}`,
              class: 'w-48',
            })
          : row.original.parentLabel || '-',
    },
  ]

  if (editing.value) {
    columns.push({
      id: 'order',
      header: 'Urutan',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        h('div', { class: 'flex gap-2' }, [
          h(
            Button,
            {
              variant: 'outline',
              'aria-label': `Naik ${row.original.name}`,
              onClick: () => {
                rows.value = moveRow(rows.value, row.index, -1)
              },
            },
            () => 'Naik',
          ),
          h(
            Button,
            {
              variant: 'outline',
              'aria-label': `Turun ${row.original.name}`,
              onClick: () => {
                rows.value = moveRow(rows.value, row.index, 1)
              },
            },
            () => 'Turun',
          ),
        ]),
    })
  }

  return columns
})

watch(gradeId, (id) => void loadLayout(id))

onMounted(() => void loadOptions())
</script>

<template>
  <Card gap="none">
    <CardHeader standard>
      <CardTitle size="md">Bidang Kajian per kelas</CardTitle>
      <template v-if="editing">
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            :disabled="saving"
            @click="cancelEdit"
          >
            Batal
          </Button>
          <Button
            :disabled="saving || rows.length === 0"
            @click="save"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </Button>
        </div>
      </template>
      <Button
        v-else
        variant="outline"
        :disabled="!gradeId"
        @click="startEdit"
      >
        Ubah
      </Button>
    </CardHeader>

    <CardContent
      variant="standard"
      class="space-y-4"
    >
      <FloatingLabelField
        label="Kelas"
        floating
        class="md:w-64"
      >
        <Select v-model="gradeModel">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Pilih kelas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="grade in grades"
              :key="grade.id"
              :value="grade.id"
            >
              {{ gradeText(grade.name) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>

      <p
        v-if="error"
        role="alert"
        class="text-control text-destructive"
      >
        {{ error }}
      </p>
      <p
        v-if="saved"
        role="status"
        class="text-control text-success"
      >
        Susunan Bidang Kajian tersimpan.
      </p>

      <DataTable
        v-if="gradeId"
        mobile="cards"
        :columns="layoutColumns"
        :data="rows"
        hide-per-page
        hide-pagination
      >
        <template #empty>
          <DataTableEmpty message="Belum ada mata pelajaran untuk kelas ini." />
        </template>
      </DataTable>

      <Empty v-else>
        <EmptyHeader>
          <EmptyTitle>Pilih kelas</EmptyTitle>
          <EmptyDescription>
            Susunan Bidang Kajian dimuat setelah kelas dipilih.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </CardContent>
  </Card>
</template>
