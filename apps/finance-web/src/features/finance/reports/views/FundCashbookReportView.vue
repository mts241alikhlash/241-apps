<script setup lang="ts">
import { computed, ref } from 'vue'
import { Filter, RefreshCw, Tags } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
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
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import {
  CATEGORY_DIRECTION_LABELS,
  CATEGORY_SCOPE_LABELS,
  JOURNAL_SOURCE_TYPE_LABELS,
  RESTRICTION_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import FundCashbookFilterFields from '../components/FundCashbookFilterFields.vue'
import ReportActions from '../components/ReportActions.vue'
import ReportPrintHeader from '../components/ReportPrintHeader.vue'
import { createCashbookColumns } from '../components/cashbookColumns'
import { useFundCashbookReport } from '../composables/useFundCashbookReport'
import { usePrintReport } from '../composables/usePrintReport'

const {
  canExport,
  page,
  pageSize,
  fundFilter,
  dateRange,
  activeFiltersCount,
  resetFilters,
  report,
  entries,
  categoryBreakdown,
  isPending,
  isError,
  refetch,
  funds,
  semesterPresets,
  exportMutation,
} = useFundCashbookReport()

const { printReport } = usePrintReport()
const filterOpen = ref(false)
const columns = computed(() => createCashbookColumns({ showFundColumn: false }))

const printSubtitle = computed(() => {
  if (!report.value) return undefined
  return `Periode ${formatAccountingDate(report.value.fromDate)} s.d. ${formatAccountingDate(report.value.toDate)}`
})

const fundLabel = computed(() => {
  if (!report.value?.fund) return 'Pos Dana: Semua Pos Dana'
  return `Pos Dana: ${report.value.fund.code} - ${report.value.fund.name}`
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader
        standard
        class="no-print"
      >
        <CardTitle size="lg">Buku Kas per Pos</CardTitle>
        <ReportActions
          class="shrink-0"
          :can-export="canExport"
          :disabled="isPending || isError"
          :exporting="exportMutation.isPending.value"
          @print="printReport"
          @export="() => exportMutation.mutate()"
        />
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div class="print-report shrink-0 space-y-4">
          <ReportPrintHeader
            class="print-only"
            title="Laporan Buku Kas per Pos"
            :subtitle="printSubtitle"
            :fund-label="fundLabel"
          />

          <Alert
            v-if="isError"
            variant="destructive"
            role="alert"
            class="no-print"
          >
            <AlertTitle>Gagal memuat Buku Kas per Pos</AlertTitle>
            <AlertDescription
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span
                >Terjadi gangguan saat mengambil laporan buku kas per pos.</span
              >
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                <RefreshCw aria-hidden="true" />
                Muat Ulang
              </Button>
            </AlertDescription>
          </Alert>

          <dl
            v-if="report"
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Pos Dana</dt>
              <dd class="flex flex-wrap items-center gap-2 font-medium">
                <span>
                  {{
                    report.fund
                      ? `${report.fund.code} - ${report.fund.name}`
                      : 'Semua Pos Dana'
                  }}
                </span>
                <Badge
                  v-if="report.fund"
                  :variant="
                    report.fund.restriction === 'RESTRICTED'
                      ? 'warning'
                      : 'info'
                  "
                >
                  {{ RESTRICTION_LABELS[report.fund.restriction] }}
                </Badge>
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Saldo Awal Pos</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(report.openingBalance) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Debit</dt>
              <dd class="font-semibold text-success tabular-nums">
                {{ formatRupiah(report.totalDebit) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Kredit</dt>
              <dd class="font-semibold text-destructive tabular-nums">
                {{ formatRupiah(report.totalCredit) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Saldo Akhir Pos
              </dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(report.endingBalance) }}
              </dd>
            </div>
          </dl>

          <DataTable
            v-if="!isError"
            class="no-print"
            mobile="cards"
            :columns="columns"
            :data="entries"
            :is-loading="isPending"
            :page="page"
            :page-size="pageSize"
            item-label="mutasi pos"
            @update:page="page = $event"
            @update:page-size="pageSize = $event"
          >
            <template #filters>
              <FundCashbookFilterFields
                v-model:fund-id="fundFilter"
                v-model:date-range="dateRange"
                :funds="funds"
                :semester-presets="semesterPresets"
                inline
              />
            </template>

            <template #mobile-filter>
              <Button
                type="button"
                variant="outline"
                class="relative shrink-0"
                data-testid="fund-cashbook-mobile-filter"
                @click="filterOpen = true"
              >
                <Filter aria-hidden="true" />
                Filter
                <span
                  v-if="activeFiltersCount"
                  class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
                >
                  {{ activeFiltersCount }}
                </span>
              </Button>
            </template>

            <template #mobile-chips>
              <div
                v-if="activeFiltersCount"
                class="flex flex-wrap gap-2"
              >
                <Button
                  type="button"
                  variant="outline"
                  @click="resetFilters"
                >
                  Atur Ulang Filter ({{ activeFiltersCount }})
                </Button>
              </div>
            </template>

            <template #empty>
              <DataTableEmpty
                message="Belum ada mutasi kas pada pos dana dan periode yang dipilih."
              >
                <Button
                  v-if="activeFiltersCount"
                  type="button"
                  variant="outline"
                  @click="resetFilters"
                >
                  Atur Ulang Filter
                </Button>
              </DataTableEmpty>
            </template>
          </DataTable>

          <Card
            v-if="report"
            gap="none"
            data-testid="fund-category-breakdown-card"
            :class="categoryBreakdown.length === 0 ? 'no-print' : undefined"
          >
            <CardHeader standard>
              <CardTitle size="md">Ringkasan per Kategori</CardTitle>
            </CardHeader>
            <CardContent variant="flush">
              <div
                v-if="categoryBreakdown.length === 0"
                class="p-4"
              >
                <Empty class="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Tags aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>Belum ada ringkasan kategori</EmptyTitle>
                    <EmptyDescription>
                      Mutasi per pos pada periode yang dipilih akan
                      dikelompokkan di sini.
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
                      <TableHead class="px-4">Kategori</TableHead>
                      <TableHead class="px-4">Arah</TableHead>
                      <TableHead class="px-4">Cakupan</TableHead>
                      <TableHead class="px-4 text-right"
                        >Masuk (Debit)</TableHead
                      >
                      <TableHead class="px-4 text-right"
                        >Keluar (Kredit)</TableHead
                      >
                      <TableHead class="px-4 text-right">Neto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow
                      v-for="(item, index) in categoryBreakdown"
                      :key="item.categoryId ?? item.categoryName"
                      :class="
                        index % 2 === 0
                          ? 'bg-card hover:bg-table-stripe-hover'
                          : 'bg-table-stripe hover:bg-table-stripe-hover'
                      "
                    >
                      <TableCell class="px-4 py-2 font-medium">
                        {{ item.categoryName }}
                      </TableCell>
                      <TableCell class="px-4 py-2">
                        {{
                          item.direction
                            ? CATEGORY_DIRECTION_LABELS[item.direction]
                            : '-'
                        }}
                      </TableCell>
                      <TableCell class="px-4 py-2">
                        {{
                          item.scope ? CATEGORY_SCOPE_LABELS[item.scope] : '-'
                        }}
                      </TableCell>
                      <TableCell class="px-4 py-2 text-right tabular-nums">
                        {{ formatRupiah(item.debit) }}
                      </TableCell>
                      <TableCell class="px-4 py-2 text-right tabular-nums">
                        {{ formatRupiah(item.credit) }}
                      </TableCell>
                      <TableCell
                        class="px-4 py-2 text-right font-semibold tabular-nums"
                        :class="
                          item.net >= 0 ? 'text-success' : 'text-destructive'
                        "
                      >
                        {{ formatRupiah(item.net) }}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div
            v-if="report"
            class="print-only rounded-md border"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="px-2">No. Bukti</TableHead>
                  <TableHead class="px-2">Tanggal</TableHead>
                  <TableHead class="px-2">Akun Kas</TableHead>
                  <TableHead class="px-2">Kategori</TableHead>
                  <TableHead class="px-2">Uraian</TableHead>
                  <TableHead class="px-2 text-right">Debit</TableHead>
                  <TableHead class="px-2 text-right">Kredit</TableHead>
                  <TableHead class="px-2 text-right">Saldo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colspan="7"
                    class="px-2 py-1.5 font-medium"
                  >
                    Saldo Awal Pos
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.openingBalance) }}
                  </TableCell>
                </TableRow>
                <TableRow
                  v-for="(entry, index) in entries"
                  :key="`${entry.journalEntryId}-${index}`"
                >
                  <TableCell class="px-2 py-1.5 tabular-nums whitespace-nowrap">
                    {{ entry.entryNumber }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(entry.entryDate) }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5">
                    {{ entry.cashAccountName }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5">
                    {{
                      entry.categoryName ??
                      JOURNAL_SOURCE_TYPE_LABELS[entry.sourceType]
                    }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 whitespace-normal">
                    {{ entry.description }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 text-right tabular-nums">
                    {{ entry.debit > 0 ? formatRupiah(entry.debit) : '-' }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 text-right tabular-nums">
                    {{ entry.credit > 0 ? formatRupiah(entry.credit) : '-' }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-medium tabular-nums"
                  >
                    {{ formatRupiah(entry.runningBalance) }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colspan="5"
                    class="px-2 py-1.5 font-semibold"
                  >
                    Total Mutasi &amp; Saldo Akhir Pos
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.totalDebit) }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.totalCredit) }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.endingBalance) }}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      </CardContent>
      <CardFooter
        plain
        class="no-print"
      />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Buku Kas per Pos"
      description="Saring buku kas per pos berdasarkan pos dana dan rentang tanggal."
      @reset="resetFilters"
    >
      <FundCashbookFilterFields
        v-model:fund-id="fundFilter"
        v-model:date-range="dateRange"
        :funds="funds"
        :semester-presets="semesterPresets"
      />
    </FinanceFilterDialog>
  </div>
</template>
