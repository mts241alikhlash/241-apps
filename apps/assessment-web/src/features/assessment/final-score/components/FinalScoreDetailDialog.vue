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
import { TableCell, TableRow } from '@mts241alikhlash/ui/table'
import { Button } from '@mts241alikhlash/ui/button'
import { ChevronDown, ChevronUp } from '@lucide/vue'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'
import type { FinalScoreItem, FinalScoreStudent } from '../api/finalScoreApi'
import ManualScoreMark from './ManualScoreMark.vue'

const props = defineProps<{
  student: FinalScoreStudent | null
  subjectName: string
  passingScore: number | null
}>()
const open = defineModel<boolean>('open', { required: true })

const TYPES = [
  ['DAILY', 'Harian', 'daily'],
  ['ASSIGNMENT', 'Tugas', 'assignment'],
  ['PRACTICAL', 'Praktikum', 'practical'],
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
  return TYPES.map(([type, label, key]) => {
    const missing = student.missingTypes?.includes(type) ?? false
    return {
      type,
      label,
      missing,
      average: missing ? 0 : student[key],
      typeWeight: weighted ? (student.typeWeights[type] ?? 0) : 1,
      items: student.items.filter((item) => item.type === type),
    }
  }).filter((section) => section.items.length > 0 || section.missing)
})

interface Section {
  no?: number
  total?: 'score' | 'predicate' | 'complete'
  type: string
  label: string
  missing?: boolean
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

const scaledValue = (item: FinalScoreItem) =>
  item.maxScore > 0 ? (item.score / item.maxScore) * 100 : 0

const itemTotals = (section: Section) => ({
  weight: section.items.reduce((sum, item) => sum + item.weight, 0),
  product: section.items.reduce(
    (sum, item) => sum + scaledValue(item) * item.weight,
    0,
  ),
})

const averageWorking = (section: Section) => {
  if (section.missing) return 'Belum ada nilai, dihitung 0'
  const weight = section.items.reduce((sum, item) => sum + item.weight, 0)
  if (section.average === null || weight <= 0) return '-'
  const total = section.items.reduce(
    (sum, item) => sum + scaledValue(item) * item.weight,
    0,
  )
  return `${fmt(total)} ÷ ${fmt(weight)} = ${fmt(section.average)}`
}

const summaryRows = computed<Section[]>(() =>
  sections.value.map((section, index) => ({ ...section, no: index + 1 })),
)

type ItemRow = FinalScoreItem & { no: number }

const itemRowsOf = (section: Section): ItemRow[] =>
  section.items.map((item, index) => ({ ...item, no: index + 1 }))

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

const center = <T,>(
  id: string,
  header: string,
  read: (row: T) => string | number,
): ColumnDef<T> => ({
  id,
  header,
  enableSorting: false,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

const summaryColumns: ColumnDef<Section>[] = [
  {
    id: 'expand',
    header: '',
    enableSorting: false,
    size: 40,
    meta: { align: 'center', mobile: 'hide', fixed: true },
    cell: ({ row }) =>
      h(
        Button,
        {
          variant: 'ghost',
          size: 'icon-xs',
          class: '-ml-1.5 -mr-0.5',
          'aria-label': isExpanded(row.original)
            ? `Tutup rincian ${row.original.label}`
            : `Buka rincian ${row.original.label}`,
          'aria-expanded': isExpanded(row.original),
          onClick: (event: Event) => {
            event.stopPropagation()
            toggleSection(row.original)
          },
        },
        () => h(isExpanded(row.original) ? ChevronUp : ChevronDown),
      ),
  },
  {
    id: 'no',
    header: 'No',
    size: 48,
    enableSorting: false,
    meta: { align: 'center', mobile: 'hide', fixed: true },
    cell: ({ row }) => row.original.no ?? '',
  },
  {
    id: 'label',
    header: 'Jenis',
    enableSorting: false,
    meta: { align: 'left', strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.label,
  },
  center('count', 'Jumlah Penilaian', (row: Section) => row.items.length),
  center('average', 'Rata-rata', (row: Section) => fmt(row.average)),
  center('typeWeight', 'Bobot', (row: Section) => fmt(row.typeWeight)),
  center('working', 'Perhitungan Rata-rata', (row: Section) =>
    averageWorking(row),
  ),
  {
    id: 'contribution',
    header: 'Nilai Akhir',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Nilai Akhir',
      mobileValue: (row: Section) => fmt(contribution(row)),
    },
    cell: ({ row }) =>
      h(TooltipProvider, { delayDuration: 200 }, () =>
        h(Tooltip, null, () => [
          h(TooltipTrigger, { asChild: true }, () =>
            h('span', fmt(contribution(row.original))),
          ),
          h(TooltipContent, { side: 'top' }, () => working(row.original)),
        ]),
      ),
  },
]

const scoreText = (row: ItemRow) =>
  row.maxScore === 100
    ? fmt(row.score)
    : `${fmt(row.score)} / ${fmt(row.maxScore)}`

const itemColumns: ColumnDef<ItemRow>[] = [
  { id: 'no', header: 'No', cell: ({ row }) => row.original.no },
  {
    id: 'name',
    header: 'Penilaian',
    meta: {
      align: 'left',
      strong: true,
      mobile: 'title',
      sortValue: (row: ItemRow) => row.name,
    },
    cell: ({ row }) => row.original.name,
  },
  {
    ...center('score', 'Skor', scoreText),
    cell: ({ row }) =>
      row.original.adjusted
        ? h(ManualScoreMark, {
            score: scoreText(row.original),
            original: fmt(row.original.originalScore ?? null),
          })
        : scoreText(row.original),
  },
  center('scaled', 'Nilai', (row: ItemRow) => scaled(row)),
  center('weight', 'Bobot', (row: ItemRow) => fmt(row.weight)),
  center('product', 'Nilai × Bobot', (row: ItemRow) =>
    fmt(scaledValue(row) * row.weight),
  ),
]

const collapsed = ref(new Set<string>())

watch(
  () => props.student,
  () => {
    collapsed.value = new Set()
  },
)

function toggleSection(section: Section) {
  const next = new Set(collapsed.value)
  if (next.has(section.type)) next.delete(section.type)
  else next.add(section.type)
  collapsed.value = next
}

const isExpanded = (section: Section) => !collapsed.value.has(section.type)

function scaled(item: FinalScoreItem) {
  return fmt(item.maxScore > 0 ? (item.score / item.maxScore) * 100 : null)
}

const counted = computed(() =>
  sections.value.filter((s) => s.average !== null && s.typeWeight > 0),
)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      size="xl"
      class="sm:max-w-4xl"
      @open-auto-focus.prevent
    >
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
              <div class="pl-20">
                <DataTable
                  :columns="itemColumns"
                  :data="itemRowsOf(row)"
                  hide-pagination
                >
                  <template #footer>
                    <TableRow
                      :class="
                        row.items.length % 2 === 0
                          ? 'bg-card hover:bg-table-stripe-hover'
                          : 'bg-table-stripe hover:bg-table-stripe-hover'
                      "
                    >
                      <TableCell
                        :colspan="4"
                        class="px-4 py-1 text-right font-medium"
                      >
                        Jumlah
                      </TableCell>
                      <TableCell class="px-4 py-1 text-center font-medium">
                        {{ fmt(itemTotals(row).weight) }}
                      </TableCell>
                      <TableCell class="px-4 py-1 text-center font-medium">
                        {{ fmt(itemTotals(row).product) }}
                      </TableCell>
                    </TableRow>
                  </template>
                </DataTable>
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
                  :colspan="7"
                  class="px-4 py-1 text-right font-medium"
                >
                  {{ row.label }}
                </TableCell>
                <TableCell class="px-4 py-1 text-center font-normal">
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
