<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Download, Layers } from '@lucide/vue'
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
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { downloadCsvExcel } from '../../shared/exportCsv'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type {
  AcademicYearRefItem,
  DashboardClassActivityRecap,
} from '../../shared/types'

const props = defineProps<{
  recaps: DashboardClassActivityRecap[]
  academicYears: AcademicYearRefItem[]
}>()

const academicYearId = defineModel<string>('academicYearId', {
  required: true,
})

const selectedClass = ref('ALL')
const selectedFeeType = ref('ALL')

const yearSelectId = useId()
const activitySelectId = useId()
const classSelectId = useId()

const classOptions = computed(() => {
  const seen = new Set<string>()
  const labels: string[] = []
  for (const row of props.recaps) {
    if (!seen.has(row.classLabel)) {
      seen.add(row.classLabel)
      labels.push(row.classLabel)
    }
  }
  return labels
})

const activityOptions = computed(() => {
  const map = new Map<string, string>()
  for (const row of props.recaps) {
    if (!map.has(row.feeTypeId)) {
      map.set(row.feeTypeId, row.feeTypeName)
    }
  }
  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'id'))
})

watch(classOptions, (options) => {
  if (selectedClass.value !== 'ALL' && !options.includes(selectedClass.value)) {
    selectedClass.value = 'ALL'
  }
})

watch(activityOptions, (options) => {
  if (
    selectedFeeType.value !== 'ALL' &&
    !options.some((item) => item.id === selectedFeeType.value)
  ) {
    selectedFeeType.value = 'ALL'
  }
})

const filteredRows = computed(() =>
  props.recaps.filter((row) => {
    if (
      selectedClass.value !== 'ALL' &&
      row.classLabel !== selectedClass.value
    ) {
      return false
    }
    if (
      selectedFeeType.value !== 'ALL' &&
      row.feeTypeId !== selectedFeeType.value
    ) {
      return false
    }
    return true
  }),
)

const totals = computed(() => {
  let billed = 0
  let paid = 0
  let remaining = 0
  for (const row of filteredRows.value) {
    billed += row.billedAmount
    paid += row.paidAmount
    remaining += row.remainingAmount
  }
  const progressPercent =
    billed > 0 ? Math.round((paid / billed) * 10000) / 100 : 0
  return { billed, paid, remaining, progressPercent }
})

function formatPercent(value: number): string {
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })}%`
}

function handleExportExcel() {
  downloadCsvExcel(
    `rekap-kegiatan-per-kelas-${todayIsoDate()}.csv`,
    [
      'Kelas / Kelompok',
      'Kegiatan / Biaya',
      'Pos Dana',
      'Jumlah Santri',
      'Tanggungan (Rp)',
      'Terbayar (Rp)',
      'Kurang (Rp)',
      'Progres (%)',
    ],
    [
      ...filteredRows.value.map((row) => [
        row.classLabel,
        row.feeTypeName,
        row.fundCode,
        row.payerCount,
        row.billedAmount,
        row.paidAmount,
        row.remainingAmount,
        row.progressPercent,
      ]),
      [
        'TOTAL',
        '',
        '',
        '',
        totals.value.billed,
        totals.value.paid,
        totals.value.remaining,
        totals.value.progressPercent,
      ],
    ],
  )
}
</script>

<template>
  <Card
    gap="none"
    data-testid="dashboard-activity-recap-card"
  >
    <CardHeader standard>
      <CardTitle size="md">
        Rekapitulasi Kegiatan Pembayaran per Kelas
      </CardTitle>
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="filteredRows.length === 0"
        data-testid="activity-recap-export-button"
        @click="handleExportExcel"
      >
        <Download aria-hidden="true" />
        Unduh Excel
      </Button>
    </CardHeader>

    <CardContent variant="flush">
      <div
        class="flex flex-wrap items-center gap-3 border-b bg-muted/20 px-4 py-3"
      >
        <FloatingLabelField
          v-if="academicYears.length > 0"
          label="Tahun Ajaran"
          :for="yearSelectId"
          class="w-fit min-w-40"
          floating
        >
          <Select
            v-model="academicYearId"
            data-testid="activity-recap-year-filter"
          >
            <SelectTrigger
              :id="yearSelectId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Tahun Ajaran</SelectItem>
              <SelectItem
                v-for="year in academicYears"
                :key="year.id"
                :value="year.id"
              >
                {{ year.name }}{{ year.isActive ? ' (Aktif)' : '' }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Kegiatan"
          :for="activitySelectId"
          class="w-fit min-w-44"
          floating
        >
          <Select
            v-model="selectedFeeType"
            data-testid="activity-recap-activity-filter"
          >
            <SelectTrigger
              :id="activitySelectId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kegiatan</SelectItem>
              <SelectItem
                v-for="activity in activityOptions"
                :key="activity.id"
                :value="activity.id"
              >
                {{ activity.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Kelas"
          :for="classSelectId"
          class="w-fit min-w-36"
          floating
        >
          <Select
            v-model="selectedClass"
            data-testid="activity-recap-class-filter"
          >
            <SelectTrigger
              :id="classSelectId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kelas</SelectItem>
              <SelectItem
                v-for="label in classOptions"
                :key="label"
                :value="label"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>
      </div>

      <div
        v-if="filteredRows.length === 0"
        class="p-4"
      >
        <Empty class="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Layers aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Belum ada rekapitulasi kegiatan</EmptyTitle>
            <EmptyDescription>
              Tagihan kegiatan pada tahun ajaran dan filter yang dipilih akan
              tampil per kelas di sini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>

      <div
        v-else
        class="overflow-x-auto"
      >
        <Table>
          <TableHeader>
            <TableRow class="bg-table-header hover:bg-table-header">
              <TableHead class="px-4">Kelas</TableHead>
              <TableHead class="px-4">Kegiatan / Biaya</TableHead>
              <TableHead class="px-4 text-right">Santri</TableHead>
              <TableHead class="px-4 text-right">Tanggungan</TableHead>
              <TableHead class="px-4 text-right">Terbayar</TableHead>
              <TableHead class="px-4 text-right">Kurang</TableHead>
              <TableHead class="px-4 text-right">Progres</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="(row, index) in filteredRows"
              :key="`${row.classLabel}-${row.feeTypeId}`"
              :class="
                index % 2 === 0
                  ? 'bg-card hover:bg-table-stripe-hover'
                  : 'bg-table-stripe hover:bg-table-stripe-hover'
              "
            >
              <TableCell class="px-4 py-2 font-medium text-foreground">
                {{ row.classLabel }}
              </TableCell>
              <TableCell class="px-4 py-2 text-foreground">
                {{ row.feeTypeName }}
              </TableCell>
              <TableCell class="px-4 py-2 text-right tabular-nums">
                {{ row.payerCount }}
              </TableCell>
              <TableCell class="px-4 py-2 text-right tabular-nums">
                {{ formatRupiah(row.billedAmount) }}
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-medium text-success tabular-nums"
              >
                {{ formatRupiah(row.paidAmount) }}
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-medium tabular-nums"
                :class="
                  row.remainingAmount > 0
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                "
              >
                {{ formatRupiah(row.remainingAmount) }}
              </TableCell>
              <TableCell class="px-4 py-2 text-right tabular-nums">
                <div
                  class="inline-flex min-w-28 items-center justify-end gap-2"
                >
                  <div
                    aria-hidden="true"
                    class="h-1.5 w-16 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      class="h-full rounded-full bg-primary"
                      :style="{
                        width: `${Math.min(100, Math.round(row.progressPercent))}%`,
                      }"
                    />
                  </div>
                  <span class="w-11 font-medium">
                    {{ formatPercent(row.progressPercent) }}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell
                colspan="3"
                class="px-4 py-2 font-semibold"
              >
                Total Rekap Terfilter
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-semibold tabular-nums"
              >
                {{ formatRupiah(totals.billed) }}
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-semibold text-success tabular-nums"
              >
                {{ formatRupiah(totals.paid) }}
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-semibold text-destructive tabular-nums"
              >
                {{ formatRupiah(totals.remaining) }}
              </TableCell>
              <TableCell
                class="px-4 py-2 text-right font-semibold tabular-nums"
              >
                {{ formatPercent(totals.progressPercent) }}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </CardContent>
  </Card>
</template>
