<script setup lang="ts">
import { computed, ref } from 'vue'
import { Filter, RefreshCw } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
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
import { usePrintReport } from '../../shared/composables/usePrintReport'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type { SavingsRecapItem } from '../../shared/types'
import ReportActions from '../components/ReportActions.vue'
import ReportPrintHeader from '../components/ReportPrintHeader.vue'
import SavingsCardDetailDialog from '../components/SavingsCardDetailDialog.vue'
import SavingsRecapFilterFields from '../components/SavingsRecapFilterFields.vue'
import { createSavingsRecapColumns } from '../components/savingsRecapColumns'
import { useSavingsRecapReport } from '../composables/useSavingsRecapReport'

const {
  canExport,
  page,
  pageSize,
  asOfDate,
  activeStatusFilter,
  search,
  activeFiltersCount,
  resetFilters,
  report,
  items,
  isFetching,
  isError,
  refetch,
  exportMutation,
} = useSavingsRecapReport()

const { printReport } = usePrintReport()
const filterOpen = ref(false)
const cardDialogOpen = ref(false)
const selectedUserId = ref<string | null>(null)

function openSavingsCard(item: SavingsRecapItem) {
  selectedUserId.value = item.userId
  cardDialogOpen.value = true
}

const columns = computed(() =>
  createSavingsRecapColumns({
    onViewCard: openSavingsCard,
  }),
)

const printSubtitle = computed(() => {
  if (!report.value) return undefined
  return `Per tanggal ${formatAccountingDate(report.value.asOfDate)}`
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
        <CardTitle size="lg">Rekap Tabungan</CardTitle>
        <ReportActions
          class="shrink-0"
          :can-export="canExport"
          :disabled="isFetching || isError"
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
            title="Laporan Rekap Tabungan Santri"
            :subtitle="printSubtitle"
          />

          <Alert
            v-if="isError"
            variant="destructive"
            role="alert"
            class="no-print"
          >
            <AlertTitle>Gagal memuat Rekap Tabungan Santri</AlertTitle>
            <AlertDescription
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span
                >Terjadi gangguan saat mengambil rekap saldo tabungan
                santri.</span
              >
              <Button
                type="button"
                variant="outline"
                data-testid="savings-recap-retry"
                @click="() => void refetch()"
              >
                <RefreshCw aria-hidden="true" />
                Muat Ulang
              </Button>
            </AlertDescription>
          </Alert>

          <dl
            v-if="report && !isError"
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
            data-testid="savings-recap-summary-strip"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Jumlah Rekening
              </dt>
              <dd class="font-medium tabular-nums">
                {{ report.totals.accountCount }} rekening
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Setoran</dt>
              <dd class="font-semibold text-success tabular-nums">
                {{ formatRupiah(report.totals.totalDeposits) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Total Penarikan
              </dt>
              <dd class="font-semibold text-destructive tabular-nums">
                {{ formatRupiah(report.totals.totalWithdrawals) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Total Kewajiban Tabungan
              </dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(report.totals.totalSavingsLiability) }}
              </dd>
            </div>
          </dl>

          <DataTable
            v-if="!isError"
            class="no-print"
            mobile="cards"
            :columns="columns"
            :data="items"
            :is-loading="isFetching"
            :page="page"
            :page-size="pageSize"
            item-label="rekening tabungan"
            @update:page="page = $event"
            @update:page-size="pageSize = $event"
            @row-click="openSavingsCard"
          >
            <template #filters>
              <SavingsRecapFilterFields
                v-model:as-of-date="asOfDate"
                v-model:active-status="activeStatusFilter"
                inline
              />
            </template>

            <template #header-right>
              <SearchInput
                v-model="search"
                class="sm:w-44"
                label="Cari nama atau NIS santri"
              />
            </template>

            <template #mobile-filter>
              <Button
                type="button"
                variant="outline"
                class="relative shrink-0"
                data-testid="savings-recap-mobile-filter"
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

            <template #mobile-toolbar>
              <SearchInput
                v-model="search"
                class="w-full"
                label="Cari nama atau NIS santri"
              />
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
                :message="
                  activeFiltersCount || search
                    ? 'Tidak ada rekening tabungan yang cocok dengan filter saat ini.'
                    : 'Belum ada data rekening tabungan santri per tanggal yang dipilih.'
                "
              >
                <Button
                  v-if="activeFiltersCount || search"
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
            v-if="report && !isError"
            class="print-only rounded-md border"
            data-testid="savings-recap-print-table"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="px-2">NIS</TableHead>
                  <TableHead class="px-2">Nama Santri</TableHead>
                  <TableHead class="px-2">Kelas</TableHead>
                  <TableHead class="px-2">Status</TableHead>
                  <TableHead class="px-2 text-right">Total Setoran</TableHead>
                  <TableHead class="px-2 text-right">Total Penarikan</TableHead>
                  <TableHead class="px-2 text-right">Saldo Akhir</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(item, index) in items"
                  :key="`${item.accountId}-${index}`"
                >
                  <TableCell class="px-2 py-1.5 tabular-nums">
                    {{ item.nis ?? '-' }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5">
                    {{ item.studentName ?? item.userId }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5">
                    {{ item.gradeName ?? '-' }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5">
                    {{ item.isActive ? 'Aktif' : 'Nonaktif' }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 text-right tabular-nums">
                    {{ formatRupiah(item.totalDeposits) }}
                  </TableCell>
                  <TableCell class="px-2 py-1.5 text-right tabular-nums">
                    {{ formatRupiah(item.totalWithdrawals) }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-medium tabular-nums"
                  >
                    {{ formatRupiah(item.currentBalance) }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colspan="4"
                    class="px-2 py-1.5 font-semibold"
                  >
                    Total Kewajiban Tabungan Santri
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.totals.totalDeposits) }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.totals.totalWithdrawals) }}
                  </TableCell>
                  <TableCell
                    class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(report.totals.totalSavingsLiability) }}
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
      title="Filter Rekap Tabungan"
      description="Saring rekap tabungan berdasarkan tanggal posisi dan status rekening."
      @reset="resetFilters"
    >
      <SavingsRecapFilterFields
        v-model:as-of-date="asOfDate"
        v-model:active-status="activeStatusFilter"
      />
    </FinanceFilterDialog>

    <SavingsCardDetailDialog
      v-model:open="cardDialogOpen"
      :user-id="selectedUserId"
      :as-of-date="asOfDate"
    />
  </div>
</template>
