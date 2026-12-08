<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import { usePrintReport } from '../../shared/composables/usePrintReport'
import { PAYER_KIND_LABELS } from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  ArrearsPayerItem,
  StudentBillsReportQuery,
} from '../../shared/types'
import ArrearsFilterFields from '../components/ArrearsFilterFields.vue'
import ArrearsProgressTab from '../components/ArrearsProgressTab.vue'
import ReportActions from '../components/ReportActions.vue'
import ReportPrintHeader from '../components/ReportPrintHeader.vue'
import StudentBillsDetailDialog from '../components/StudentBillsDetailDialog.vue'
import { createArrearsColumns } from '../components/arrearsColumns'
import { useArrearsReport } from '../composables/useArrearsReport'

const router = useRouter()

const {
  canExport,
  canCreatePayment,
  page,
  pageSize,
  payerKindFilter,
  studentStatusFilter,
  fundFilter,
  academicYearFilter,
  overdueOnlyFilter,
  gradeFilter,
  gradeOptions,
  asOfDate,
  search,
  activeFiltersCount,
  resetFilters,
  report,
  items,
  isFetching,
  isError,
  refetch,
  funds,
  academicYears,
  exportMutation,
} = useArrearsReport()

const { printReport } = usePrintReport()
const activeTab = ref('arrears')
const filterOpen = ref(false)
const detailOpen = ref(false)
const selectedUserId = ref<string | null>(null)

function openStudentDetail(item: ArrearsPayerItem) {
  selectedUserId.value = item.payerUserId
  detailOpen.value = true
}

function goToPay(payload: {
  payerUserId: string
  payerKind: ArrearsPayerItem['payerKind']
}) {
  detailOpen.value = false
  void router.push({
    name: 'finance-payments-new',
    query: {
      payerUserId: payload.payerUserId,
      payerKind: payload.payerKind,
    },
  })
}

const columns = computed(() =>
  createArrearsColumns({
    onView: openStudentDetail,
    canPay: canCreatePayment.value,
    onPay: (item) =>
      goToPay({
        payerUserId: item.payerUserId,
        payerKind: item.payerKind,
      }),
  }),
)

const studentDetailFilters = computed<StudentBillsReportQuery>(() => ({
  ...(asOfDate.value && { asOfDate: asOfDate.value }),
  ...(fundFilter.value !== 'ALL' && { fundId: fundFilter.value }),
  ...(academicYearFilter.value !== 'ALL' && {
    academicYearId: academicYearFilter.value,
  }),
}))

const printSubtitle = computed(() => {
  if (!report.value) return undefined
  return `Per tanggal ${formatAccountingDate(report.value.asOfDate)}`
})

const selectedFundLabel = computed(() => {
  if (fundFilter.value === 'ALL') return undefined
  const found = funds.value.find((fund) => fund.id === fundFilter.value)
  return found ? `Pos Dana: ${found.name}` : undefined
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
        <CardTitle size="lg">Tunggakan &amp; Piutang</CardTitle>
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
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <Tabs
          v-model="activeTab"
          class="shrink-0"
        >
          <Card
            gap="none"
            class="overflow-hidden"
          >
            <CardHeader
              class="no-print flex flex-row items-stretch justify-between gap-3 border-b bg-muted/30 px-4 py-0 [.border-b]:pb-0"
            >
              <TabsList class="-mb-px items-stretch border-b-0">
                <TabsTrigger value="arrears">Daftar Tunggakan</TabsTrigger>
                <TabsTrigger value="progress">Rekap Progres</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent value="arrears">
                <div class="print-report shrink-0 space-y-4">
                  <ReportPrintHeader
                    class="print-only"
                    title="Laporan Tunggakan & Piutang Santri"
                    :subtitle="printSubtitle"
                    :fund-label="selectedFundLabel"
                  />

                  <Alert
                    v-if="isError"
                    variant="destructive"
                    role="alert"
                    class="no-print"
                  >
                    <AlertTitle
                      >Gagal memuat Laporan Tunggakan &amp; Piutang</AlertTitle
                    >
                    <AlertDescription
                      class="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span
                        >Terjadi gangguan saat mengambil rekap piutang
                        terbuka.</span
                      >
                      <Button
                        type="button"
                        variant="outline"
                        data-testid="arrears-retry"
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
                    data-testid="arrears-summary-strip"
                  >
                    <div class="flex flex-col gap-0.5">
                      <dt class="text-control text-muted-foreground">
                        Jumlah Pembayar
                      </dt>
                      <dd class="font-medium tabular-nums">
                        {{ report.totals.payerCount }} pembayar ({{
                          report.totals.openBillCount
                        }}
                        tagihan)
                      </dd>
                    </div>
                    <div class="flex flex-col gap-0.5">
                      <dt class="text-control text-muted-foreground">
                        Cicilan Berjalan
                      </dt>
                      <dd class="font-semibold tabular-nums">
                        {{
                          formatRupiah(
                            report.totals.runningInstallmentRemaining,
                          )
                        }}
                      </dd>
                    </div>
                    <div class="flex flex-col gap-0.5">
                      <dt class="text-control text-muted-foreground">
                        Menunggak
                      </dt>
                      <dd
                        class="font-semibold tabular-nums"
                        :class="
                          report.totals.overdueAmount > 0
                            ? 'text-destructive'
                            : 'text-foreground'
                        "
                      >
                        {{ formatRupiah(report.totals.overdueAmount) }}
                      </dd>
                    </div>
                    <div class="flex flex-col gap-0.5">
                      <dt class="text-control text-muted-foreground">
                        Total Piutang Terbuka
                      </dt>
                      <dd class="font-semibold tabular-nums">
                        {{ formatRupiah(report.totals.totalRemaining) }}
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
                    item-label="pembayar"
                    @update:page="page = $event"
                    @update:page-size="pageSize = $event"
                    @row-click="openStudentDetail"
                  >
                    <template #filters>
                      <ArrearsFilterFields
                        v-model:payer-kind="payerKindFilter"
                        v-model:student-status="studentStatusFilter"
                        v-model:fund-id="fundFilter"
                        v-model:academic-year-id="academicYearFilter"
                        v-model:overdue-only="overdueOnlyFilter"
                        v-model:grade-name="gradeFilter"
                        v-model:as-of-date="asOfDate"
                        :funds="funds"
                        :academic-years="academicYears"
                        :grade-options="gradeOptions"
                        inline
                      />
                    </template>

                    <template #header-right>
                      <SearchInput
                        v-model="search"
                        class="sm:w-44"
                        label="Cari nama atau kode pembayar"
                      />
                    </template>

                    <template #mobile-filter>
                      <Button
                        type="button"
                        variant="outline"
                        class="relative shrink-0"
                        data-testid="arrears-mobile-filter"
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
                        label="Cari nama atau kode pembayar"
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
                            ? 'Tidak ada data piutang yang cocok dengan filter saat ini.'
                            : 'Tidak ada piutang terbuka per tanggal yang dipilih.'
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
                    data-testid="arrears-print-table"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead class="px-2">Nama Pembayar</TableHead>
                          <TableHead class="px-2">Kode</TableHead>
                          <TableHead class="px-2">Kategori</TableHead>
                          <TableHead class="px-2 text-right">Tagihan</TableHead>
                          <TableHead class="px-2 text-right"
                            >Cicilan Berjalan</TableHead
                          >
                          <TableHead class="px-2 text-right"
                            >Menunggak</TableHead
                          >
                          <TableHead class="px-2 text-right"
                            >Total Sisa</TableHead
                          >
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow
                          v-for="(item, index) in items"
                          :key="`${item.payerUserId}-${index}`"
                        >
                          <TableCell class="px-2 py-1.5">{{
                            item.payerName
                          }}</TableCell>
                          <TableCell class="px-2 py-1.5 tabular-nums">
                            {{ item.payerCode }}
                          </TableCell>
                          <TableCell class="px-2 py-1.5">
                            {{ PAYER_KIND_LABELS[item.payerKind] }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right tabular-nums"
                          >
                            {{ item.openBillCount }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right tabular-nums"
                          >
                            {{ formatRupiah(item.runningInstallmentRemaining) }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right tabular-nums"
                          >
                            {{ formatRupiah(item.overdueAmount) }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right font-medium tabular-nums"
                          >
                            {{ formatRupiah(item.totalRemaining) }}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell
                            colspan="3"
                            class="px-2 py-1.5 font-semibold"
                          >
                            Total Piutang Terbuka
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right font-semibold tabular-nums"
                          >
                            {{ report.totals.openBillCount }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right font-semibold tabular-nums"
                          >
                            {{
                              formatRupiah(
                                report.totals.runningInstallmentRemaining,
                              )
                            }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right font-semibold tabular-nums"
                          >
                            {{ formatRupiah(report.totals.overdueAmount) }}
                          </TableCell>
                          <TableCell
                            class="px-2 py-1.5 text-right font-semibold tabular-nums"
                          >
                            {{ formatRupiah(report.totals.totalRemaining) }}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="progress">
                <ArrearsProgressTab
                  :active="activeTab === 'progress'"
                  :fund-id="fundFilter"
                  :academic-year-id="academicYearFilter"
                />
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter
        plain
        class="no-print"
      />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Tunggakan & Piutang"
      description="Saring laporan piutang berdasarkan kategori pembayar, pos dana, tahun ajaran, jatuh tempo, dan tanggal."
      @reset="resetFilters"
    >
      <ArrearsFilterFields
        v-model:payer-kind="payerKindFilter"
        v-model:student-status="studentStatusFilter"
        v-model:fund-id="fundFilter"
        v-model:academic-year-id="academicYearFilter"
        v-model:overdue-only="overdueOnlyFilter"
        v-model:grade-name="gradeFilter"
        v-model:as-of-date="asOfDate"
        :funds="funds"
        :academic-years="academicYears"
        :grade-options="gradeOptions"
      />
    </FinanceFilterDialog>

    <StudentBillsDetailDialog
      v-model:open="detailOpen"
      :user-id="selectedUserId"
      :filters="studentDetailFilters"
      :can-pay="canCreatePayment"
      @pay="goToPay"
    />
  </div>
</template>
