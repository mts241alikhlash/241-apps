<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import type { ColumnDef } from '@tanstack/vue-table'
import { DataTable } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import { ChevronDown, ChevronUp } from '@lucide/vue'
import { TableCell, TableRow } from '@mts241alikhlash/ui/table'
import type { FinalScoreItem, FinalScoreStudent } from '../api/finalScoreApi'

const props = defineProps<{
  student: FinalScoreStudent | null
  subjectName: string
  passingScore: number | null
}>()
const open = defineModel<boolean>('open', { required: true })

const TYPES = [
  ['DAILY', 'Harian', 'daily'],
  ['ASSIGNMENT', 'Tugas', 'assignment'],
  ['MIDTERM', 'ASTS', 'midterm'],
  ['FINAL', 'ASAS', 'final'],
] as const

const fmt = (value: number | null) =>
  value === null
    ? '-'
    : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

const sections = computed<Section[]>(() => {
  const student = props.student
  if (!student) return []
  const weighted = Object.keys(student.typeWeights).length > 0
  return TYPES.map(([type, label, key]) => ({
    type,
    label,
    average: student[key],
    typeWeight: weighted ? (student.typeWeights[type] ?? 0) : 1,
    items: student.items.filter((item) => item.type === type),
  })).filter((section) => section.items.length > 0)
})

interface Section {
  total?: 'score' | 'predicate' | 'complete'
  type: string
  label: string
  average: number | null
  typeWeight: number
  items: FinalScoreItem[]
}

const totalWeight = computed(() =>
  counted.value.reduce((sum, s) => sum + s.typeWeight, 0),
)

const contribution = (section: Section) =>
  section.average === null || totalWeight.value === 0 || section.typeWeight <= 0
    ? null
    : (section.average * section.typeWeight) / totalWeight.value

const working = (section: Section) => {
  if (section.total === 'score') {
    return fmt(props.student?.score ?? null)
  }
  if (section.total === 'predicate') return props.student?.predicate ?? '-'
  if (section.total === 'complete') {
    const state = props.student?.isComplete
    return state === null || state === undefined
      ? '-'
      : state
        ? 'Tuntas'
        : 'Belum tuntas'
  }
  const value = contribution(section)
  return value === null
    ? 'Tidak dihitung'
    : `${fmt(section.average)} × ${fmt(section.typeWeight)} ÷ ${fmt(totalWeight.value)} = ${fmt(value)}`
}

const summaryRows = computed<Section[]>(() => sections.value)

const footerRows = computed(() =>
  (
    [
      ['score', 'Nilai Akhir'],
      ['predicate', 'Predikat'],
      ['complete', 'Ketuntasan'],
    ] as const
  ).map(([total, label]) => ({
    label,
    value: working({
      total,
      type: total,
      label,
      average: null,
      typeWeight: 0,
      items: [],
    }),
  })),
)

const summaryColumns: ColumnDef<Section>[] = [
  {
    id: 'expand',
    header: '',
    enableSorting: false,
    size: 40,
    meta: { align: 'center', mobile: 'hide' },
    cell: ({ row }) =>
      h(
        Button,
        {
          variant: 'ghost',
          size: 'icon-xs',
          'aria-label': isExpanded(row.original)
            ? `Tutup rincian ${row.original.label}`
            : `Buka rincian ${row.original.label}`,
          'aria-expanded': isExpanded(row.original),
          onClick: () => toggleSection(row.original),
        },
        () => h(isExpanded(row.original) ? ChevronUp : ChevronDown),
      ),
  },
  {
    id: 'label',
    header: 'Jenis',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.label,
  },
  {
    id: 'count',
    header: 'Jumlah Penilaian',
    meta: {
      align: 'center',
      mobileLabel: 'Jumlah Penilaian',
      mobileValue: (row: Section) => (row.total ? '' : row.items.length),
    },
    cell: ({ row }) => (row.original.total ? '' : row.original.items.length),
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: (row: Section) => (row.total ? '' : fmt(row.average)),
    },
    cell: ({ row }) => (row.original.total ? '' : fmt(row.original.average)),
  },
  {
    id: 'typeWeight',
    header: 'Bobot Jenis',
    meta: {
      align: 'center',
      mobileLabel: 'Bobot Jenis',
      mobileValue: (row: Section) =>
        row.total && row.total !== 'score' ? '' : fmt(row.typeWeight),
    },
    cell: ({ row }) =>
      row.original.total && row.original.total !== 'score'
        ? ''
        : fmt(row.original.typeWeight),
  },
  {
    id: 'working',
    header: 'Perhitungan',
    meta: {
      align: 'center',
      mobileLabel: 'Perhitungan',
      mobileValue: (row: Section) => working(row),
    },
    cell: ({ row }) => working(row.original),
  },
]

const expanded = ref(new Set<string>())

watch(
  () => props.student,
  () => {
    expanded.value = new Set()
  },
)

function toggleSection(section: Section) {
  const next = new Set(expanded.value)
  if (next.has(section.type)) next.delete(section.type)
  else next.add(section.type)
  expanded.value = next
}

const isExpanded = (section: Section) => expanded.value.has(section.type)

const itemColumns: ColumnDef<FinalScoreItem>[] = [
  {
    id: 'name',
    header: 'Penilaian',
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'score',
    header: 'Nilai',
    meta: {
      align: 'center',
      mobileLabel: 'Nilai',
      mobileValue: (row: FinalScoreItem) =>
        `${fmt(row.score)} / ${fmt(row.maxScore)}`,
    },
    cell: ({ row }) =>
      `${fmt(row.original.score)} / ${fmt(row.original.maxScore)}`,
  },
  {
    id: 'scaled',
    header: 'Skala 100',
    meta: {
      align: 'center',
      mobileLabel: 'Skala 100',
      mobileValue: (row: FinalScoreItem) => scaled(row),
    },
    cell: ({ row }) => scaled(row.original),
  },
  {
    id: 'weight',
    header: 'Bobot',
    meta: {
      align: 'center',
      mobileLabel: 'Bobot',
      mobileValue: (row: FinalScoreItem) => fmt(row.weight),
    },
    cell: ({ row }) => fmt(row.original.weight),
  },
]

function scaled(item: FinalScoreItem) {
  return fmt(item.maxScore > 0 ? (item.score / item.maxScore) * 100 : null)
}

const counted = computed(() =>
  sections.value.filter((s) => s.average !== null && s.typeWeight > 0),
)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent size="xl">
      <DialogHeader standard>
        <DialogTitle>
          {{ student?.studentName ?? 'Siswa' }}
        </DialogTitle>
        <DialogDescription>Rincian perhitungan nilai akhir.</DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <p
          v-if="sections.length === 0"
          class="text-muted-foreground"
        >
          Belum ada nilai untuk siswa ini.
        </p>
        <template v-if="sections.length > 0">
          <DataTable
            mobile="cards"
            :columns="summaryColumns"
            :data="summaryRows"
            :row-clickable="() => true"
            :row-expanded="isExpanded"
            hide-pagination
            @row-click="toggleSection"
          >
            <template #expanded="{ row }">
              <div class="pl-12">
                <DataTable
                  :columns="itemColumns"
                  :data="row.items"
                  hide-pagination
                />
              </div>
            </template>
            <template #footer>
              <TableRow
                v-for="(row, index) in footerRows"
                :key="row.label"
                :class="
                  (summaryRows.length + index) % 2 === 0
                    ? 'bg-card hover:bg-table-stripe-hover'
                    : 'bg-table-stripe hover:bg-table-stripe-hover'
                "
              >
                <TableCell
                  :colspan="5"
                  class="px-4 py-1 text-right font-medium"
                >
                  {{ row.label }}
                </TableCell>
                <TableCell
                  class="px-4 py-1 text-center font-normal tabular-nums"
                >
                  {{ row.value }}
                </TableCell>
              </TableRow>
            </template>
          </DataTable>
        </template>
      </DialogBody>
    </DialogContent>
  </Dialog>
</template>
