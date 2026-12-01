<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, onMounted, ref, toRaw, watch } from 'vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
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
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { gradeApi } from '@/features/academic/grade/api/gradeApi'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { subjectApi } from '@/features/academic/subject'
import { subjectLayoutApi } from '../api/subjectLayoutApi'
import {
  buildLayoutRows,
  moveRow,
  toLayoutPayload,
  type LayoutRow,
} from '../layout/layoutRows'

interface GradeOption {
  id: string
  name: string
}

const { can } = useRoleGuard()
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
    const [gradeList, subjectList] = await Promise.all([
      gradeApi.getGrades({ limit: PAGINATION.REFERENCE_LIMIT }),
      subjectApi.getSubjects({ limit: PAGINATION.REFERENCE_LIMIT }),
    ])
    grades.value = [...(gradeList.data.data ?? [])].sort(
      (a, b) => a.level - b.level,
    )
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
    const res = await subjectLayoutApi.get(id)
    rows.value = buildLayoutRows(subjects.value, res.data.data)
  } catch {
    error.value = 'Susunan mapel tidak dapat dimuat.'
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
    await subjectLayoutApi.save(gradeId.value, toLayoutPayload(rows.value))
    draftRows.value = null
    editing.value = false
    saved.value = true
  } catch {
    error.value = 'Susunan gagal disimpan. Coba lagi.'
  } finally {
    saving.value = false
  }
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
      id: 'parentLabel',
      header: 'Sub-kelompok (opsional)',
      meta: {
        align: 'left',
        mobileLabel: 'Sub-kelompok (opsional)',
        mobileValue: (row: LayoutRow) => row.parentLabel || '-',
      },
      cell: ({ row }) =>
        editing.value
          ? h(Input, {
              modelValue: row.original.parentLabel,
              'onUpdate:modelValue': (value: string | number) =>
                updateParent(row.index, String(value ?? '')),
              maxlength: 120,
              'aria-label': `Sub-kelompok ${row.original.name}`,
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
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Urutan Mapel</CardTitle>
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
          v-else-if="can('subjects.update')"
          :disabled="!gradeId"
          @click="startEdit"
        >
          Ubah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <FloatingLabelField
          label="Tingkat"
          floating
          class="md:w-64"
        >
          <Select v-model="gradeModel">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Pilih tingkat" />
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
          Susunan mapel tersimpan.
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
            <DataTableEmpty
              message="Belum ada mata pelajaran untuk kelas ini."
            />
          </template>
        </DataTable>

        <Empty v-else>
          <EmptyHeader>
            <EmptyTitle>Pilih kelas</EmptyTitle>
            <EmptyDescription>
              Susunan mapel dimuat setelah tingkat dipilih.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
