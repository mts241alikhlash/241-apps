<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Filter, Plus } from '@lucide/vue'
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../shared/config'
import { downloadCsvExcel } from '../../shared/exportCsv'
import { extractFinanceError, formatAccountingDate } from '../../shared/format'
import type { StudentPaymentItem } from '../../shared/types'
import { createPaymentColumns } from '../components/paymentColumns'
import PaymentFilterFields from '../components/PaymentFilterFields.vue'
import PaymentProofUploadDialog from '../components/PaymentProofUploadDialog.vue'
import TransferConfirmationsTab from '../components/TransferConfirmationsTab.vue'
import ReceiptPrintDialog from '../../shared/components/ReceiptPrintDialog.vue'
import { paymentsService } from '../services/paymentsService'
import { usePayments } from '../composables/usePayments'

const router = useRouter()

const {
  canRead,
  canCreate,
  canVoid,
  page,
  pageSize,
  sort,
  payerFilter,
  gradeFilter,
  cashAccountFilter,
  statusFilter,
  dateRange,
  search,
  activeFiltersCount,
  resetFilters,
  payments,
  totalItems,
  isPending,
  isError,
  refetch,
  cashAccounts,
  grades,
  students,
  applicants,
  payerDirectory,
  uploadProofMutation,
  voidMutation,
  downloadProof,
} = usePayments()

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)

const activeTab = ref<'payments' | 'transfers'>('payments')

const filterOpen = ref(false)

const receiptPaymentId = ref<string | null>(null)
const receiptOpen = ref(false)

function openReceiptById(paymentId: string) {
  receiptPaymentId.value = paymentId
  receiptOpen.value = true
}

const uploadTarget = ref<StudentPaymentItem | null>(null)
const uploadError = ref<string | null>(null)

const voidTarget = ref<StudentPaymentItem | null>(null)
const voidError = ref<string | null>(null)

function openCreate() {
  void router.push({ name: 'finance-payments-new' })
}

function handleExportCsv() {
  downloadCsvExcel(
    'pembayaran-loket.csv',
    [
      'No. Kuitansi',
      'Tanggal',
      'Nama Pembayar',
      'Kode',
      'Tingkat / Kelas',
      'Akun Kas',
      'Metode',
      'Total',
      'Status',
      'Catatan',
    ],
    payments.value.map((row) => {
      const payer = payerDirectory.value.get(row.payerUserId)
      return [
        row.receiptNumber,
        formatAccountingDate(row.paymentDate),
        payer?.name ?? row.payerUserId,
        payer?.code ?? '-',
        payer?.gradeName ?? '-',
        cashAccountsById.value.get(row.cashAccountId)?.name ??
          row.cashAccountId,
        PAYMENT_METHOD_LABELS[row.paymentMethod],
        row.totalAmount,
        PAYMENT_STATUS_LABELS[row.status],
        row.note ?? '',
      ]
    }),
  )
}

function openReceipt(payment: StudentPaymentItem) {
  receiptPaymentId.value = payment.id
  receiptOpen.value = true
}

function openUploadProof(payment: StudentPaymentItem) {
  uploadError.value = null
  uploadTarget.value = payment
}

function openVoid(payment: StudentPaymentItem) {
  voidError.value = null
  voidTarget.value = payment
}

async function handleUploadProof(payload: { id: string; file: File }) {
  uploadError.value = null
  try {
    await uploadProofMutation.mutateAsync(payload)
    uploadTarget.value = null
  } catch (error: unknown) {
    uploadError.value = extractFinanceError(
      error,
      'Gagal mengunggah berkas bukti pembayaran.',
    )
  }
}

async function handleVoid(payload: {
  voidReason: string
  reversalDate?: string
}) {
  if (!voidTarget.value) return
  voidError.value = null
  try {
    await voidMutation.mutateAsync({
      id: voidTarget.value.id,
      payload,
    })
    voidTarget.value = null
  } catch (error: unknown) {
    voidError.value = extractFinanceError(
      error,
      'Gagal membatalkan pembayaran loket.',
    )
  }
}

const columns = computed(() =>
  createPaymentColumns({
    cashAccountsById: cashAccountsById.value,
    payerDirectory: payerDirectory.value,
    canCreate: canCreate.value,
    canVoid: canVoid.value,
    onPrintReceipt: openReceipt,
    onUploadProof: openUploadProof,
    onDownloadProof: (payment) => {
      void downloadProof(payment)
    },
    onVoid: openVoid,
  }),
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Pembayaran Loket</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
          data-testid="payments-no-read-alert"
        >
          <AlertTitle>Akses daftar pembayaran tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar pembayaran loket
            (finance-payments.read).
          </AlertDescription>
        </Alert>

        <Tabs
          v-else
          v-model="activeTab"
          class="shrink-0"
        >
          <Card
            gap="none"
            class="overflow-hidden"
          >
            <CardHeader
              class="flex flex-row flex-wrap items-stretch justify-between gap-3 border-b bg-muted/30 px-4 py-0 [.border-b]:pb-0"
            >
              <TabsList class="-mb-px items-stretch border-b-0">
                <TabsTrigger value="payments">Riwayat Pembayaran</TabsTrigger>
                <TabsTrigger value="transfers">Konfirmasi Transfer</TabsTrigger>
              </TabsList>
              <div
                v-if="activeTab === 'payments'"
                class="my-1.5 flex shrink-0 flex-wrap items-center gap-2 self-center"
              >
                <Button
                  v-if="payments.length > 0"
                  type="button"
                  variant="outline"
                  data-testid="export-payments-button"
                  @click="handleExportCsv"
                >
                  <Download aria-hidden="true" />
                  Unduh Excel
                </Button>
                <Button
                  v-if="canCreate"
                  type="button"
                  class="shrink-0"
                  data-testid="add-payment-button"
                  @click="openCreate"
                >
                  <Plus aria-hidden="true" />
                  Tambah
                </Button>
              </div>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent value="payments">
                <Alert
                  v-if="isError"
                  variant="destructive"
                  role="alert"
                  class="shrink-0"
                >
                  <AlertTitle>Gagal memuat daftar pembayaran</AlertTitle>
                  <AlertDescription
                    class="flex items-center justify-between gap-2"
                  >
                    <span
                      >Terjadi gangguan saat mengambil daftar pembayaran
                      loket.</span
                    >
                    <Button
                      type="button"
                      variant="outline"
                      @click="() => void refetch()"
                    >
                      Muat Ulang
                    </Button>
                  </AlertDescription>
                </Alert>

                <DataTable
                  v-else
                  mobile="cards"
                  :columns="columns"
                  :data="payments"
                  :is-loading="isPending"
                  :total-items="totalItems"
                  :page="page"
                  :page-size="pageSize"
                  :sort="sort"
                  item-label="pembayaran"
                  @update:page="page = $event"
                  @update:page-size="pageSize = $event"
                  @update:sort="sort = $event"
                  @row-click="openReceipt"
                >
                  <template #filters>
                    <PaymentFilterFields
                      v-model:payer-user-id="payerFilter"
                      v-model:grade-id="gradeFilter"
                      v-model:cash-account-id="cashAccountFilter"
                      v-model:status="statusFilter"
                      v-model:date-range="dateRange"
                      :cash-accounts="cashAccounts"
                      :grades="grades"
                      :students="students"
                      :applicants="applicants"
                      inline
                    />
                  </template>

                  <template #header-right>
                    <SearchInput
                      v-model="search"
                      class="sm:w-44"
                      label="Cari kuitansi, nama, atau NIS"
                    />
                  </template>

                  <template #mobile-filter>
                    <Button
                      type="button"
                      variant="outline"
                      class="relative shrink-0"
                      data-testid="payments-mobile-filter"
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
                      label="Cari kuitansi, nama, atau NIS"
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
                        activeFiltersCount
                          ? 'Tidak ada pembayaran yang cocok dengan filter saat ini.'
                          : 'Belum ada pembayaran loket yang dicatat.'
                      "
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
              </TabsContent>

              <TabsContent value="transfers">
                <TransferConfirmationsTab
                  :can-read="canRead"
                  :can-create="canCreate"
                  :cash-accounts="cashAccounts"
                  @print-receipt="openReceiptById"
                />
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Pembayaran Loket"
      description="Saring daftar pembayaran berdasarkan pembayar, akun kas, status, dan rentang tanggal."
      @reset="resetFilters"
    >
      <PaymentFilterFields
        v-model:payer-user-id="payerFilter"
        v-model:grade-id="gradeFilter"
        v-model:cash-account-id="cashAccountFilter"
        v-model:status="statusFilter"
        v-model:date-range="dateRange"
        :cash-accounts="cashAccounts"
        :grades="grades"
        :students="students"
        :applicants="applicants"
      />
    </FinanceFilterDialog>

    <ReceiptPrintDialog
      v-model:open="receiptOpen"
      :payment-id="receiptPaymentId"
      :fetch-receipt="paymentsService.getReceipt"
      query-key-scope="payments"
    />

    <PaymentProofUploadDialog
      :open="uploadTarget !== null"
      :payment="uploadTarget"
      :submitting="uploadProofMutation.isPending.value"
      :error-message="uploadError"
      @update:open="(val) => val || (uploadTarget = null)"
      @submit="handleUploadProof"
    />

    <VoidReasonDialog
      :open="voidTarget !== null"
      title="Batalkan Pembayaran Loket"
      confirm-label="Batalkan Pembayaran"
      :document-number="voidTarget?.receiptNumber"
      :submitting="voidMutation.isPending.value"
      :error-message="voidError"
      @update:open="(val) => val || (voidTarget = null)"
      @submit="handleVoid"
    />
  </div>
</template>
