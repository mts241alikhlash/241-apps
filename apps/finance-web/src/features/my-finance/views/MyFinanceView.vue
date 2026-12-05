<script setup lang="ts">
import { computed, ref } from 'vue'
import { Filter, RefreshCw } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import FinanceFilterDialog from '@/features/finance/shared/components/FinanceFilterDialog.vue'
import ReceiptPrintDialog from '@/features/finance/shared/components/ReceiptPrintDialog.vue'
import { formatRupiah } from '@/features/finance/shared/format'
import type {
  StudentBillItem,
  StudentPaymentItem,
} from '@/features/finance/shared/types'
import {
  createMyBillColumns,
  createMyPaymentColumns,
  createMySavingsColumns,
} from '../components/myFinanceColumns'
import MyBillDetailDialog from '../components/MyBillDetailDialog.vue'
import MyBillFilterFields from '../components/MyBillFilterFields.vue'
import MyPaymentFilterFields from '../components/MyPaymentFilterFields.vue'
import MySavingsFilterFields from '../components/MySavingsFilterFields.vue'
import { useMyFinance } from '../composables/useMyFinance'
import { myFinanceService } from '../services/myFinanceService'

const {
  canReadBills,
  canReadSavings,
  activeTab,
  summary,
  summaryPending,
  summaryError,
  refetchSummary,
  billsPage,
  billsPageSize,
  billsSort,
  billStatusFilter,
  billScheduleFilter,
  activeBillFiltersCount,
  resetBillFilters,
  bills,
  billsTotalItems,
  billsLoading,
  billsError,
  refetchBills,
  paymentsPage,
  paymentsPageSize,
  paymentsSort,
  paymentStatusFilter,
  paymentDateRange,
  activePaymentFiltersCount,
  resetPaymentFilters,
  payments,
  paymentsTotalItems,
  paymentsLoading,
  paymentsError,
  refetchPayments,
  savingsPage,
  savingsPageSize,
  savingsSort,
  savingsTypeFilter,
  savingsStatusFilter,
  savingsDateRange,
  activeSavingsFiltersCount,
  resetSavingsFilters,
  savingsTransactions,
  savingsMeta,
  savingsTotalItems,
  savingsBalance,
  savingsPending,
  savingsLoading,
  savingsError,
  refetchSavings,
} = useMyFinance()

const billFilterOpen = ref(false)
const paymentFilterOpen = ref(false)
const savingsFilterOpen = ref(false)

const selectedBill = ref<StudentBillItem | null>(null)
const billDetailOpen = ref(false)

const receiptPaymentId = ref<string | null>(null)
const receiptOpen = ref(false)

function openBillDetail(bill: StudentBillItem) {
  selectedBill.value = bill
  billDetailOpen.value = true
}

function openReceipt(payment: StudentPaymentItem) {
  receiptPaymentId.value = payment.id
  receiptOpen.value = true
}

const billColumns = computed(() =>
  createMyBillColumns({
    onView: openBillDetail,
  }),
)

const paymentColumns = computed(() =>
  createMyPaymentColumns({
    onPrintReceipt: openReceipt,
  }),
)

const savingsColumns = computed(() => createMySavingsColumns())
</script>

<template>
  <div
    class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2"
    data-testid="my-finance-view"
  >
    <Alert
      v-if="canReadBills && summaryError"
      variant="destructive"
      role="alert"
      data-testid="my-finance-summary-error-alert"
    >
      <AlertTitle>Gagal memuat ringkasan keuangan</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>Terjadi gangguan saat mengambil ringkasan tagihan Anda.</span>
        <Button
          type="button"
          variant="outline"
          data-testid="my-finance-summary-retry"
          @click="() => void refetchSummary()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <Alert
      v-if="canReadSavings && savingsError"
      variant="destructive"
      role="alert"
      data-testid="my-finance-savings-error-alert"
    >
      <AlertTitle>Gagal memuat data tabungan</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span
          >Terjadi gangguan saat mengambil saldo dan mutasi tabungan Anda.</span
        >
        <Button
          type="button"
          variant="outline"
          data-testid="my-finance-savings-retry"
          @click="() => void refetchSavings()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <div
      v-if="
        (canReadBills && !summaryError && (summaryPending || summary)) ||
        (canReadSavings &&
          !savingsError &&
          (savingsPending || savingsBalance !== null))
      "
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <template
        v-if="canReadBills && !summaryError && (summaryPending || summary)"
      >
        <Card
          gap="none"
          data-testid="my-finance-total-remaining-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Total Sisa Tagihan</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <Skeleton
              v-if="summaryPending"
              class="h-8 w-36"
            />
            <p
              v-else
              class="text-2xl font-semibold text-foreground tabular-nums"
            >
              {{ formatRupiah(summary?.totalRemaining ?? 0) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              {{ summary?.unpaidBillCount ?? 0 }} tagihan belum lunas
            </p>
          </CardContent>
        </Card>

        <Card
          gap="none"
          data-testid="my-finance-running-installment-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Sisa Cicilan Berjalan</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <Skeleton
              v-if="summaryPending"
              class="h-8 w-36"
            />
            <p
              v-else
              class="text-2xl font-semibold text-foreground tabular-nums"
            >
              {{ formatRupiah(summary?.runningInstallmentRemaining ?? 0) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Tagihan atau cicilan yang belum melewati jatuh tempo.
            </p>
          </CardContent>
        </Card>

        <Card
          gap="none"
          data-testid="my-finance-overdue-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Menunggak</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <Skeleton
              v-if="summaryPending"
              class="h-8 w-36"
            />
            <p
              v-else
              class="text-2xl font-semibold tabular-nums"
              :class="
                (summary?.overdueAmount ?? 0) > 0
                  ? 'text-destructive'
                  : 'text-foreground'
              "
            >
              {{ formatRupiah(summary?.overdueAmount ?? 0) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Tagihan yang telah melewati tanggal jatuh tempo.
            </p>
          </CardContent>
        </Card>
      </template>

      <Card
        v-if="
          canReadSavings &&
          !savingsError &&
          (savingsPending || savingsBalance !== null)
        "
        gap="none"
        data-testid="my-finance-savings-card"
      >
        <CardHeader standard>
          <CardTitle size="md">Saldo Tabungan Saya</CardTitle>
        </CardHeader>
        <CardContent variant="standard">
          <Skeleton
            v-if="savingsPending && savingsBalance === null"
            class="h-8 w-36"
          />
          <p
            v-else-if="savingsBalance !== null"
            class="text-2xl font-semibold text-foreground tabular-nums"
          >
            {{ formatRupiah(savingsBalance) }}
          </p>
          <p class="mt-1 text-control text-muted-foreground">
            Saldo aktif tabungan santri saat ini.
          </p>
        </CardContent>
      </Card>
    </div>

    <Alert
      v-if="!canReadBills && !canReadSavings"
      data-testid="my-finance-no-access-alert"
    >
      <AlertTitle>Akses keuangan pribadi tidak tersedia</AlertTitle>
      <AlertDescription>
        Anda belum memiliki izin untuk melihat tagihan maupun tabungan pribadi.
      </AlertDescription>
    </Alert>

    <Tabs
      v-if="canReadBills || canReadSavings"
      v-model="activeTab"
    >
      <TabsList class="min-w-0 max-w-full">
        <TabsTrigger
          v-if="canReadBills"
          value="bills"
        >
          Tagihan &amp; Cicilan
        </TabsTrigger>
        <TabsTrigger
          v-if="canReadBills"
          value="payments"
        >
          Riwayat &amp; Kuitansi
        </TabsTrigger>
        <TabsTrigger
          v-if="canReadSavings"
          value="savings"
        >
          Tabungan Saya
        </TabsTrigger>
      </TabsList>

      <TabsContent
        v-if="canReadBills"
        value="bills"
        class="pt-4"
      >
        <Alert
          v-if="billsError"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat daftar tagihan</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Terjadi gangguan saat mengambil daftar tagihan Anda.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void refetchBills()"
            >
              <RefreshCw aria-hidden="true" />
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <DataTable
          v-else
          mobile="cards"
          :columns="billColumns"
          :data="bills"
          :is-loading="billsLoading"
          :total-items="billsTotalItems"
          :page="billsPage"
          :page-size="billsPageSize"
          :sort="billsSort"
          item-label="tagihan"
          @update:page="billsPage = $event"
          @update:page-size="billsPageSize = $event"
          @update:sort="billsSort = $event"
          @row-click="openBillDetail"
        >
          <template #filters>
            <MyBillFilterFields
              v-model:status="billStatusFilter"
              v-model:schedule="billScheduleFilter"
              inline
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="my-bills-mobile-filter"
              @click="billFilterOpen = true"
            >
              <Filter aria-hidden="true" />
              Filter
              <span
                v-if="activeBillFiltersCount"
                class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
              >
                {{ activeBillFiltersCount }}
              </span>
            </Button>
          </template>

          <template #mobile-chips>
            <div
              v-if="activeBillFiltersCount"
              class="flex flex-wrap gap-2"
            >
              <Button
                type="button"
                variant="outline"
                @click="resetBillFilters"
              >
                Atur Ulang Filter ({{ activeBillFiltersCount }})
              </Button>
            </div>
          </template>

          <template #empty>
            <DataTableEmpty
              :message="
                activeBillFiltersCount
                  ? 'Tidak ada tagihan yang cocok dengan filter saat ini.'
                  : 'Belum ada tagihan atau cicilan yang tercatat.'
              "
            >
              <Button
                v-if="activeBillFiltersCount"
                type="button"
                variant="outline"
                @click="resetBillFilters"
              >
                Atur Ulang Filter
              </Button>
            </DataTableEmpty>
          </template>
        </DataTable>
      </TabsContent>

      <TabsContent
        v-if="canReadBills"
        value="payments"
        class="pt-4"
      >
        <Alert
          v-if="paymentsError"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat riwayat pembayaran</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span
              >Terjadi gangguan saat mengambil riwayat pembayaran Anda.</span
            >
            <Button
              type="button"
              variant="outline"
              @click="() => void refetchPayments()"
            >
              <RefreshCw aria-hidden="true" />
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <DataTable
          v-else
          mobile="cards"
          :columns="paymentColumns"
          :data="payments"
          :is-loading="paymentsLoading"
          :total-items="paymentsTotalItems"
          :page="paymentsPage"
          :page-size="paymentsPageSize"
          :sort="paymentsSort"
          item-label="pembayaran"
          @update:page="paymentsPage = $event"
          @update:page-size="paymentsPageSize = $event"
          @update:sort="paymentsSort = $event"
          @row-click="openReceipt"
        >
          <template #filters>
            <MyPaymentFilterFields
              v-model:status="paymentStatusFilter"
              v-model:date-range="paymentDateRange"
              inline
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="my-payments-mobile-filter"
              @click="paymentFilterOpen = true"
            >
              <Filter aria-hidden="true" />
              Filter
              <span
                v-if="activePaymentFiltersCount"
                class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
              >
                {{ activePaymentFiltersCount }}
              </span>
            </Button>
          </template>

          <template #mobile-chips>
            <div
              v-if="activePaymentFiltersCount"
              class="flex flex-wrap gap-2"
            >
              <Button
                type="button"
                variant="outline"
                @click="resetPaymentFilters"
              >
                Atur Ulang Filter ({{ activePaymentFiltersCount }})
              </Button>
            </div>
          </template>

          <template #empty>
            <DataTableEmpty
              :message="
                activePaymentFiltersCount
                  ? 'Tidak ada pembayaran yang cocok dengan filter saat ini.'
                  : 'Belum ada riwayat pembayaran tagihan.'
              "
            >
              <Button
                v-if="activePaymentFiltersCount"
                type="button"
                variant="outline"
                @click="resetPaymentFilters"
              >
                Atur Ulang Filter
              </Button>
            </DataTableEmpty>
          </template>
        </DataTable>
      </TabsContent>

      <TabsContent
        v-if="canReadSavings"
        value="savings"
        class="space-y-4 pt-4"
      >
        <template v-if="!savingsError">
          <dl
            v-if="savingsMeta"
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Status Rekening
              </dt>
              <dd>
                <Badge
                  :variant="savingsMeta.isActive ? 'success' : 'secondary'"
                >
                  {{ savingsMeta.isActive ? 'Aktif' : 'Belum Aktif' }}
                </Badge>
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Saldo Tabungan</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(savingsMeta.currentBalance) }}
              </dd>
            </div>
          </dl>

          <DataTable
            mobile="cards"
            :columns="savingsColumns"
            :data="savingsTransactions"
            :is-loading="savingsLoading"
            :total-items="savingsTotalItems"
            :page="savingsPage"
            :page-size="savingsPageSize"
            :sort="savingsSort"
            item-label="mutasi tabungan"
            @update:page="savingsPage = $event"
            @update:page-size="savingsPageSize = $event"
            @update:sort="savingsSort = $event"
          >
            <template #filters>
              <MySavingsFilterFields
                v-model:type="savingsTypeFilter"
                v-model:status="savingsStatusFilter"
                v-model:date-range="savingsDateRange"
                inline
              />
            </template>

            <template #mobile-filter>
              <Button
                type="button"
                variant="outline"
                class="relative shrink-0"
                data-testid="my-savings-mobile-filter"
                @click="savingsFilterOpen = true"
              >
                <Filter aria-hidden="true" />
                Filter
                <span
                  v-if="activeSavingsFiltersCount"
                  class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
                >
                  {{ activeSavingsFiltersCount }}
                </span>
              </Button>
            </template>

            <template #mobile-chips>
              <div
                v-if="activeSavingsFiltersCount"
                class="flex flex-wrap gap-2"
              >
                <Button
                  type="button"
                  variant="outline"
                  @click="resetSavingsFilters"
                >
                  Atur Ulang Filter ({{ activeSavingsFiltersCount }})
                </Button>
              </div>
            </template>

            <template #empty>
              <DataTableEmpty
                :message="
                  activeSavingsFiltersCount
                    ? 'Tidak ada mutasi tabungan yang cocok dengan filter saat ini.'
                    : 'Belum ada mutasi tabungan santri.'
                "
              >
                <Button
                  v-if="activeSavingsFiltersCount"
                  type="button"
                  variant="outline"
                  @click="resetSavingsFilters"
                >
                  Atur Ulang Filter
                </Button>
              </DataTableEmpty>
            </template>
          </DataTable>
        </template>
      </TabsContent>
    </Tabs>

    <FinanceFilterDialog
      v-model:open="billFilterOpen"
      title="Filter Tagihan Saya"
      description="Saring tagihan berdasarkan status dan jadwal jatuh tempo."
      @reset="resetBillFilters"
    >
      <MyBillFilterFields
        v-model:status="billStatusFilter"
        v-model:schedule="billScheduleFilter"
      />
    </FinanceFilterDialog>

    <FinanceFilterDialog
      v-model:open="paymentFilterOpen"
      title="Filter Riwayat Pembayaran"
      description="Saring riwayat pembayaran berdasarkan status dan rentang tanggal."
      @reset="resetPaymentFilters"
    >
      <MyPaymentFilterFields
        v-model:status="paymentStatusFilter"
        v-model:date-range="paymentDateRange"
      />
    </FinanceFilterDialog>

    <FinanceFilterDialog
      v-model:open="savingsFilterOpen"
      title="Filter Mutasi Tabungan"
      description="Saring mutasi tabungan berdasarkan jenis, status, dan rentang tanggal."
      @reset="resetSavingsFilters"
    >
      <MySavingsFilterFields
        v-model:type="savingsTypeFilter"
        v-model:status="savingsStatusFilter"
        v-model:date-range="savingsDateRange"
      />
    </FinanceFilterDialog>

    <MyBillDetailDialog
      v-model:open="billDetailOpen"
      :bill="selectedBill"
    />

    <ReceiptPrintDialog
      v-model:open="receiptOpen"
      :payment-id="receiptPaymentId"
      :fetch-receipt="myFinanceService.getPaymentReceipt"
      query-key-scope="my-finance"
    />
  </div>
</template>
