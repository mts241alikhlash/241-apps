<script setup lang="ts">
import { computed, ref } from 'vue'
import { Filter, RefreshCw } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
import { JOURNAL_SOURCE_TYPE_LABELS } from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import CashbookFilterFields from '../components/CashbookFilterFields.vue'
import ReportActions from '../components/ReportActions.vue'
import ReportPrintHeader from '../components/ReportPrintHeader.vue'
import { createCashbookColumns } from '../components/cashbookColumns'
import { useCashbookReport } from '../composables/useCashbookReport'
import { usePrintReport } from '../composables/usePrintReport'

const {
  canExport,
  page,
  pageSize,
  cashAccountFilter,
  fundFilter,
  dateRange,
  activeFiltersCount,
  resetFilters,
  report,
  entries,
  isPending,
  isError,
  refetch,
  cashAccounts,
  funds,
  semesterPresets,
  exportMutation,
} = useCashbookReport()

const { printReport } = usePrintReport()
const filterOpen = ref(false)
const columns = computed(() => createCashbookColumns({ showFundColumn: true }))

const printSubtitle = computed(() => {
  if (!report.value) return undefined
  return `Periode ${formatAccountingDate(report.value.fromDate)} s.d. ${formatAccountingDate(report.value.toDate)}`
})

const selectedAccountLabel = computed(() => {
  if (cashAccountFilter.value === 'ALL') return undefined
  const found = cashAccounts.value.find(
    (ca) => ca.id === cashAccountFilter.value,
  )
  return found ? `Akun Kas: ${found.name}` : undefined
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
        <CardTitle size="lg">Buku Kas Umum</CardTitle>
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
            title="Laporan Buku Kas Umum"
            :subtitle="printSubtitle"
            :fund-label="selectedAccountLabel"
          />

          <Alert
            v-if="isError"
            variant="destructive"
            role="alert"
            class="no-print"
          >
            <AlertTitle>Gagal memuat Buku Kas Umum</AlertTitle>
            <AlertDescription
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span
                >Terjadi gangguan saat mengambil laporan buku kas umum.</span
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
              <dt class="text-control text-muted-foreground">Periode</dt>
              <dd class="font-medium tabular-nums">
                {{ formatAccountingDate(report.fromDate) }} s.d.
                {{ formatAccountingDate(report.toDate) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Saldo Awal</dt>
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
              <dt class="text-control text-muted-foreground">Saldo Akhir</dt>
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
            item-label="mutasi kas"
            @update:page="page = $event"
            @update:page-size="pageSize = $event"
          >
            <template #filters>
              <CashbookFilterFields
                v-model:cash-account-id="cashAccountFilter"
                v-model:fund-id="fundFilter"
                v-model:date-range="dateRange"
                :cash-accounts="cashAccounts"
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
                data-testid="cashbook-mobile-filter"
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
                message="Belum ada mutasi kas pada akun dan periode yang dipilih."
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
                  <TableHead class="px-2">Pos Dana</TableHead>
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
                    colspan="8"
                    class="px-2 py-1.5 font-medium"
                  >
                    Saldo Awal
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
                    {{ entry.fundName ?? '-' }}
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
                    colspan="6"
                    class="px-2 py-1.5 font-semibold"
                  >
                    Total Mutasi &amp; Saldo Akhir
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
      title="Filter Buku Kas Umum"
      description="Saring mutasi buku kas umum berdasarkan akun kas, pos dana, dan rentang tanggal."
      @reset="resetFilters"
    >
      <CashbookFilterFields
        v-model:cash-account-id="cashAccountFilter"
        v-model:fund-id="fundFilter"
        v-model:date-range="dateRange"
        :cash-accounts="cashAccounts"
        :funds="funds"
        :semester-presets="semesterPresets"
      />
    </FinanceFilterDialog>
  </div>
</template>
