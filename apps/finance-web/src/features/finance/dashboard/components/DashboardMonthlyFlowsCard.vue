<script setup lang="ts">
import { computed } from 'vue'
import { BarChart3 } from '@lucide/vue'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  ChartAxis,
  ChartContainer,
  ChartCrosshair,
  ChartGroupedBar,
  ChartTooltip,
  ChartTooltipContent,
  ChartXYContainer,
  componentToString,
  type ChartConfig,
} from '@mts241alikhlash/ui/chart'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { MONTH_NAMES } from '../../shared/config'
import { formatMonthLabel, formatRupiah } from '../../shared/format'
import type { DashboardMonthlyPoint } from '../../shared/types'

const props = defineProps<{
  monthlySeries: DashboardMonthlyPoint[]
}>()

interface MonthlyChartDatum {
  month: string
  shortLabel: string
  fullLabel: string
  inflow: number
  outflow: number
}

const chartData = computed<MonthlyChartDatum[]>(() =>
  props.monthlySeries.map((point) => {
    const monthName = MONTH_NAMES[point.monthNumber - 1] ?? point.month
    return {
      month: point.month,
      shortLabel: `${monthName.slice(0, 3)} ${String(point.year).slice(-2)}`,
      fullLabel: formatMonthLabel(point.year, point.monthNumber),
      inflow: point.inflow,
      outflow: point.outflow,
    }
  }),
)

const chartConfig = {
  inflow: {
    label: 'Pemasukan',
    color: 'var(--success)',
  },
  outflow: {
    label: 'Pengeluaran',
    color: 'var(--destructive)',
  },
} satisfies ChartConfig

const xAccessor = (_d: MonthlyChartDatum, i: number) => i
const yAccessors = [
  (d: MonthlyChartDatum) => d.inflow,
  (d: MonthlyChartDatum) => d.outflow,
]
const barColors = ['var(--success)', 'var(--destructive)']

const xTickFormat = (i: number) =>
  chartData.value[Math.round(i)]?.shortLabel ?? ''

function yTickFormat(tick: number): string {
  const abs = Math.abs(tick)
  if (abs >= 1_000_000_000) {
    return `${(tick / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`
  }
  if (abs >= 1_000_000) {
    return `${(tick / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  }
  if (abs >= 1_000) {
    return `${Math.round(tick / 1_000)} rb`
  }
  return String(Math.round(tick))
}

const tooltipTemplate = componentToString(chartConfig, ChartTooltipContent, {
  labelFormatter: (i) =>
    chartData.value[Math.round(Number(i))]?.fullLabel ?? '',
})

const maxFlow = computed(() =>
  Math.max(
    1,
    ...props.monthlySeries.map((item) => Math.max(item.inflow, item.outflow)),
  ),
)

function barWidth(amount: number): string {
  const ratio = Math.min(100, Math.round((amount / maxFlow.value) * 100))
  return `${ratio}%`
}
</script>

<template>
  <Card gap="none">
    <CardHeader standard>
      <CardTitle size="md">Ringkasan Arus Kas Bulanan</CardTitle>
      <div class="flex items-center gap-4 text-xs text-muted-foreground">
        <span class="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            class="inline-block size-2.5 rounded-xs bg-success"
          />
          Pemasukan
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            class="inline-block size-2.5 rounded-xs bg-destructive"
          />
          Pengeluaran
        </span>
      </div>
    </CardHeader>
    <CardContent variant="flush">
      <p class="border-b px-4 py-2 text-control text-muted-foreground">
        Grafik dan rincian Pemasukan vs Pengeluaran (12 bulan terakhir)
      </p>
      <div
        v-if="monthlySeries.length === 0"
        class="p-4"
      >
        <Empty class="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BarChart3 aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Belum ada arus kas bulanan</EmptyTitle>
            <EmptyDescription>
              Transaksi kas masuk dan kas keluar yang telah diposting akan
              muncul pada ringkasan ini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>

      <template v-else>
        <div
          class="border-b px-4 py-4"
          data-testid="monthly-cashflow-chart"
        >
          <div class="h-64 w-full">
            <ChartContainer
              :config="chartConfig"
              class="h-full w-full"
              cursor
            >
              <ChartXYContainer
                :data="chartData"
                :margin="{ top: 16, right: 16, bottom: 28, left: 56 }"
              >
                <ChartGroupedBar
                  :x="xAccessor"
                  :y="yAccessors"
                  :color="barColors"
                  :rounded-corners="3"
                  :bar-padding="0.15"
                />
                <ChartAxis
                  type="x"
                  :x="xAccessor"
                  :tick-format="xTickFormat"
                  :num-ticks="chartData.length"
                  :grid-line="false"
                  :tick-line="false"
                />
                <ChartAxis
                  type="y"
                  :num-ticks="5"
                  :tick-format="yTickFormat"
                  :grid-line="true"
                  :tick-line="false"
                />
                <ChartCrosshair
                  v-if="tooltipTemplate"
                  :x="xAccessor"
                  :y="yAccessors"
                  :color="barColors"
                  :template="tooltipTemplate"
                />
                <ChartTooltip />
              </ChartXYContainer>
            </ChartContainer>
          </div>
        </div>

        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow class="bg-table-header hover:bg-table-header">
                <TableHead class="px-4">Bulan</TableHead>
                <TableHead class="px-4 text-right">Pemasukan</TableHead>
                <TableHead class="px-4 text-right">Pengeluaran</TableHead>
                <TableHead class="px-4 text-right">Selisih Bersih</TableHead>
                <TableHead class="hidden px-4 sm:table-cell">
                  Perbandingan
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="(point, index) in monthlySeries"
                :key="point.month"
                :class="
                  index % 2 === 0
                    ? 'bg-card hover:bg-table-stripe-hover'
                    : 'bg-table-stripe hover:bg-table-stripe-hover'
                "
              >
                <TableCell class="px-4 py-2 font-medium text-foreground">
                  {{ formatMonthLabel(point.year, point.monthNumber) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-medium text-success tabular-nums"
                >
                  {{ formatRupiah(point.inflow) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-medium text-destructive tabular-nums"
                >
                  {{ formatRupiah(point.outflow) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums"
                  :class="point.net >= 0 ? 'text-success' : 'text-destructive'"
                >
                  {{ formatRupiah(point.net) }}
                </TableCell>
                <TableCell class="hidden px-4 py-2 sm:table-cell">
                  <div
                    aria-hidden="true"
                    class="flex min-w-28 flex-col gap-1"
                  >
                    <div
                      class="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        class="h-full rounded-full bg-success"
                        :style="{ width: barWidth(point.inflow) }"
                      />
                    </div>
                    <div
                      class="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        class="h-full rounded-full bg-destructive"
                        :style="{ width: barWidth(point.outflow) }"
                      />
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </template>
    </CardContent>
  </Card>
</template>
