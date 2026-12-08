<script setup lang="ts">
import { computed, ref } from 'vue'
import { Copy, Download, Filter, RefreshCw, Send } from '@lucide/vue'
import { toast } from 'vue-sonner'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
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
import FinanceFilterDialog from '@/features/finance/shared/components/FinanceFilterDialog.vue'
import ReceiptPrintDialog from '@/features/finance/shared/components/ReceiptPrintDialog.vue'
import {
  TRANSFER_CONFIRMATION_STATUS_LABELS,
  TRANSFER_CONFIRMATION_STATUS_VARIANTS,
} from '@/features/finance/shared/config'
import {
  extractFinanceError,
  formatAccountingDate,
  formatRupiah,
} from '@/features/finance/shared/format'
import type {
  StudentBillItem,
  StudentPaymentItem,
} from '@/features/finance/shared/types'
import type { CreateMeTransferConfirmationPayload } from '../api/myFinanceApi'
import {
  createMyBillColumns,
  createMyPaymentColumns,
  createMySavingsColumns,
} from '../components/myFinanceColumns'
import MyBillDetailDialog from '../components/MyBillDetailDialog.vue'
import MyBillFilterFields from '../components/MyBillFilterFields.vue'
import MyPaymentFilterFields from '../components/MyPaymentFilterFields.vue'
import MySavingsFilterFields from '../components/MySavingsFilterFields.vue'
import TransferConfirmationDialog from '../components/TransferConfirmationDialog.vue'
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
  bankAccounts,
  transferDialogOpen,
  transferableBills,
  transferPage,
  transferStatusFilter,
  transferConfirmations,
  transferConfirmationsTotalPages,
  transferConfirmationsLoading,
  transferConfirmationsError,
  refetchTransferConfirmations,
  createTransferConfirmationMutation,
  downloadTransferProof,
} = useMyFinance()

const billFilterOpen = ref(false)
const paymentFilterOpen = ref(false)
const savingsFilterOpen = ref(false)

const selectedBill = ref<StudentBillItem | null>(null)
const billDetailOpen = ref(false)

const receiptPaymentId = ref<string | null>(null)
const receiptOpen = ref(false)

const transferDialogError = ref<string | null>(null)

function openTransferDialog() {
  transferDialogError.value = null
  transferDialogOpen.value = true
}

async function handleSubmitTransferConfirmation(
  payload: CreateMeTransferConfirmationPayload,
) {
  transferDialogError.value = null
  try {
    await createTransferConfirmationMutation.mutateAsync(payload)
    transferDialogOpen.value = false
  } catch (error: unknown) {
    transferDialogError.value = extractFinanceError(
      error,
      'Gagal mengirim konfirmasi transfer.',
    )
  }
}

async function copyAccountNumber(accountNumber: string) {
  try {
    await navigator.clipboard.writeText(accountNumber)
    toast.success('Nomor rekening berhasil disalin.')
  } catch {
    toast.error('Gagal menyalin nomor rekening.')
  }
}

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
    class="flex min-h-0 flex-1 flex-col"
    data-testid="my-finance-view"
  >
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Keuangan Saya</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="canReadBills && summaryError"
          variant="destructive"
          role="alert"
          class="shrink-0"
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
          class="shrink-0"
          data-testid="my-finance-savings-error-alert"
        >
          <AlertTitle>Gagal memuat data tabungan</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span
              >Terjadi gangguan saat mengambil saldo dan mutasi tabungan
              Anda.</span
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
          class="grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-4"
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
          class="shrink-0"
          data-testid="my-finance-no-access-alert"
        >
          <AlertTitle>Akses keuangan pribadi tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin untuk melihat tagihan maupun tabungan
            pribadi.
          </AlertDescription>
        </Alert>

        <Tabs
          v-if="canReadBills || canReadSavings"
          v-model="activeTab"
          class="shrink-0"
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
              v-if="canReadBills"
              value="transfers"
            >
              Konfirmasi Transfer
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
                <span
                  >Terjadi gangguan saat mengambil daftar tagihan Anda.</span
                >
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
                  >Terjadi gangguan saat mengambil riwayat pembayaran
                  Anda.</span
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
            v-if="canReadBills"
            value="transfers"
            class="space-y-4 pt-4"
          >
            <div class="rounded-md border bg-muted/20 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="text-control font-semibold text-foreground">
                    Rekening Bank Resmi Madrasah
                  </h3>
                  <p class="text-xs text-muted-foreground">
                    Lakukan transfer ke salah satu rekening di bawah, lalu kirim
                    bukti transfer agar segera diverifikasi bendahara.
                  </p>
                </div>
                <Button
                  type="button"
                  :disabled="bankAccounts.length === 0"
                  data-testid="open-transfer-confirmation-button"
                  @click="openTransferDialog"
                >
                  <Send aria-hidden="true" />
                  Kirim Konfirmasi
                </Button>
              </div>

              <div
                v-if="bankAccounts.length === 0"
                class="text-control text-muted-foreground"
              >
                Belum ada rekening bank aktif yang tersedia untuk transfer.
              </div>

              <div
                v-else
                class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                <div
                  v-for="account in bankAccounts"
                  :key="account.id"
                  class="flex items-start justify-between gap-2 rounded-md border bg-card p-3"
                >
                  <div class="min-w-0 space-y-0.5">
                    <p class="text-control font-semibold text-foreground">
                      {{ account.bankName || account.name }}
                    </p>
                    <p class="text-sm font-semibold text-primary tabular-nums">
                      {{ account.accountNumber || '-' }}
                    </p>
                    <p
                      v-if="account.accountHolder"
                      class="text-xs text-muted-foreground"
                    >
                      a.n. {{ account.accountHolder }}
                    </p>
                  </div>
                  <Button
                    v-if="account.accountNumber"
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="Salin nomor rekening"
                    @click="
                      () => void copyAccountNumber(account.accountNumber!)
                    "
                  >
                    <Copy aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-control font-semibold text-foreground">
                Riwayat Konfirmasi Transfer
              </h3>
              <div class="w-44">
                <Select v-model="transferStatusFilter">
                  <SelectTrigger>
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Status</SelectItem>
                    <SelectItem value="PENDING">Menunggu</SelectItem>
                    <SelectItem value="APPROVED">Diterima</SelectItem>
                    <SelectItem value="REJECTED">Ditolak</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Alert
              v-if="transferConfirmationsError"
              variant="destructive"
              role="alert"
            >
              <AlertTitle>Gagal memuat riwayat konfirmasi transfer</AlertTitle>
              <AlertDescription
                class="flex flex-wrap items-center justify-between gap-2"
              >
                <span
                  >Terjadi gangguan saat mengambil data konfirmasi
                  transfer.</span
                >
                <Button
                  type="button"
                  variant="outline"
                  @click="() => void refetchTransferConfirmations()"
                >
                  <RefreshCw aria-hidden="true" />
                  Muat Ulang
                </Button>
              </AlertDescription>
            </Alert>

            <div
              v-else-if="
                transferConfirmationsLoading &&
                transferConfirmations.length === 0
              "
              class="space-y-2"
            >
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
            </div>

            <div
              v-else-if="transferConfirmations.length === 0"
              class="rounded-md border p-6 text-center text-control text-muted-foreground"
            >
              Belum ada konfirmasi transfer yang dikirim.
            </div>

            <div
              v-else
              class="overflow-x-auto rounded-md border"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead class="px-3">No. Konfirmasi</TableHead>
                    <TableHead class="px-3">Tanggal</TableHead>
                    <TableHead class="px-3">Rekening Tujuan</TableHead>
                    <TableHead class="px-3">Rincian Tagihan</TableHead>
                    <TableHead class="px-3 text-right">Nominal</TableHead>
                    <TableHead class="px-3">Status</TableHead>
                    <TableHead class="px-3 text-right">Bukti</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow
                    v-for="item in transferConfirmations"
                    :key="item.id"
                  >
                    <TableCell
                      class="px-3 py-2 font-medium tabular-nums whitespace-nowrap"
                    >
                      {{ item.confirmationNumber }}
                    </TableCell>
                    <TableCell class="px-3 py-2 tabular-nums whitespace-nowrap">
                      {{ formatAccountingDate(item.transferDate) }}
                    </TableCell>
                    <TableCell class="px-3 py-2">
                      <div>
                        {{ item.targetBankName || item.targetCashAccountName }}
                      </div>
                      <div
                        v-if="item.targetAccountNumber"
                        class="text-xs text-muted-foreground tabular-nums"
                      >
                        {{ item.targetAccountNumber }}
                      </div>
                    </TableCell>
                    <TableCell class="px-3 py-2">
                      <div
                        v-for="line in item.items"
                        :key="line.id"
                        class="text-xs"
                      >
                        {{ line.billItemDescription }} ({{
                          formatRupiah(line.amount)
                        }})
                      </div>
                    </TableCell>
                    <TableCell
                      class="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                    >
                      {{ formatRupiah(item.amount) }}
                    </TableCell>
                    <TableCell class="px-3 py-2">
                      <Badge
                        :variant="
                          TRANSFER_CONFIRMATION_STATUS_VARIANTS[item.status]
                        "
                      >
                        {{ TRANSFER_CONFIRMATION_STATUS_LABELS[item.status] }}
                      </Badge>
                      <p
                        v-if="
                          item.status === 'APPROVED' &&
                          item.studentPaymentReceiptNumber
                        "
                        class="mt-1 text-xs text-muted-foreground tabular-nums"
                      >
                        Kuitansi: {{ item.studentPaymentReceiptNumber }}
                      </p>
                      <p
                        v-if="
                          item.status === 'REJECTED' && item.rejectionReason
                        "
                        class="mt-1 text-xs text-destructive"
                      >
                        Alasan: {{ item.rejectionReason }}
                      </p>
                    </TableCell>
                    <TableCell class="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        :data-testid="`my-transfer-proof-button-${item.id}`"
                        @click="() => void downloadTransferProof(item)"
                      >
                        <Download aria-hidden="true" />
                        Unduh Bukti
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <div
              v-if="transferConfirmationsTotalPages > 1"
              class="flex items-center justify-between gap-2 text-control text-muted-foreground"
            >
              <span>
                Halaman {{ transferPage }} dari
                {{ transferConfirmationsTotalPages }}
              </span>
              <div class="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="transferPage <= 1"
                  @click="transferPage -= 1"
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="transferPage >= transferConfirmationsTotalPages"
                  @click="transferPage += 1"
                >
                  Berikutnya
                </Button>
              </div>
            </div>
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
                  <dt class="text-control text-muted-foreground">
                    Saldo Tabungan
                  </dt>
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
      </CardContent>
      <CardFooter plain />
    </Card>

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

    <TransferConfirmationDialog
      v-model:open="transferDialogOpen"
      :bank-accounts="bankAccounts"
      :bills="transferableBills"
      :submitting="createTransferConfirmationMutation.isPending.value"
      :error-message="transferDialogError"
      @submit="handleSubmitTransferConfirmation"
    />
  </div>
</template>
