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
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import {
  CASH_TRANSACTION_STATUS_LABELS,
  CATEGORY_DIRECTION_LABELS,
} from '../../shared/config'
import { downloadCsvExcel } from '../../shared/exportCsv'
import { extractFinanceError, formatAccountingDate } from '../../shared/format'
import type { CashTransactionItem } from '../../shared/types'
import TransactionDetailDialog from '../components/TransactionDetailDialog.vue'
import TransactionFilterFields from '../components/TransactionFilterFields.vue'
import { createTransactionColumns } from '../components/transactionColumns'
import { useTransactions } from '../composables/useTransactions'

const router = useRouter()

const {
  canRead,
  canCreate,
  canSubmit,
  canVoid,
  page,
  pageSize,
  sort,
  directionFilter,
  statusFilter,
  fundFilter,
  dateRange,
  search,
  activeFiltersCount,
  resetFilters,
  transactions,
  totalItems,
  isPending,
  isError,
  refetch,
  cashAccounts,
  funds,
  submitMutation,
  uploadProofMutation,
  voidMutation,
  downloadProof,
} = useTransactions()

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)
const fundsById = computed(
  () => new Map(funds.value.map((item) => [item.id, item])),
)

const detailOpen = ref(false)
const detailTxId = ref<string | null>(null)
const detailTx = computed(
  () => transactions.value.find((item) => item.id === detailTxId.value) ?? null,
)

const voidTarget = ref<CashTransactionItem | null>(null)
const voidError = ref<string | null>(null)
const filterOpen = ref(false)

function openCreate() {
  void router.push({ name: 'finance-transaction-create' })
}

function handleExportCsv() {
  downloadCsvExcel(
    'transaksi-kas.csv',
    [
      'No. Dokumen',
      'Tanggal',
      'Arah',
      'Pos Dana',
      'Akun Kas',
      'Uraian',
      'Nominal',
      'Status',
    ],
    transactions.value.map((tx) => [
      tx.documentNumber,
      formatAccountingDate(tx.transactionDate),
      CATEGORY_DIRECTION_LABELS[tx.direction],
      fundsById.value.get(tx.fundId)?.name ?? tx.fundId,
      cashAccountsById.value.get(tx.cashAccountId)?.name ?? tx.cashAccountId,
      tx.description,
      tx.amount,
      CASH_TRANSACTION_STATUS_LABELS[tx.status],
    ]),
  )
}

function openEdit(tx: CashTransactionItem) {
  void router.push({
    name: 'finance-transaction-edit',
    params: { id: tx.id },
  })
}

function openDetail(tx: CashTransactionItem) {
  detailTxId.value = tx.id
  detailOpen.value = true
}

function openVoid(tx: CashTransactionItem) {
  voidError.value = null
  voidTarget.value = tx
}

async function handleSubmitRow(tx: CashTransactionItem) {
  try {
    await submitMutation.mutateAsync(tx.id)
    detailOpen.value = false
  } catch {
    return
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
      voidReason: payload.voidReason,
      reversalDate: payload.reversalDate,
    })
    voidTarget.value = null
    detailOpen.value = false
  } catch (error: unknown) {
    voidError.value = extractFinanceError(
      error,
      'Gagal membatalkan transaksi kas.',
    )
  }
}

const columns = computed(() =>
  createTransactionColumns({
    cashAccountsById: cashAccountsById.value,
    fundsById: fundsById.value,
    canEdit: canCreate.value,
    canSubmit: canSubmit.value,
    canVoid: canVoid.value,
    onView: openDetail,
    onEdit: openEdit,
    onSubmit: (tx) => {
      void handleSubmitRow(tx)
    },
    onVoid: openVoid,
    onDownloadProof: (tx) => {
      void downloadProof(tx)
    },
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
        <CardTitle size="lg">Kas Harian</CardTitle>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            v-if="canRead && transactions.length > 0"
            type="button"
            variant="outline"
            data-testid="export-transactions-button"
            @click="handleExportCsv"
          >
            <Download aria-hidden="true" />
            Unduh Excel
          </Button>
          <Button
            v-if="canCreate"
            type="button"
            class="shrink-0"
            data-testid="add-transaction-button"
            @click="openCreate"
          >
            <Plus aria-hidden="true" />
            Tambah
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
          data-testid="transactions-no-read-alert"
        >
          <AlertTitle>Akses daftar transaksi tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar kas harian
            (finance-transactions.read).
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat transaksi kas</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span
              >Terjadi gangguan saat mengambil daftar transaksi kas
              harian.</span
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
          :data="transactions"
          :is-loading="isPending"
          :total-items="totalItems"
          :page="page"
          :page-size="pageSize"
          :sort="sort"
          item-label="transaksi kas"
          @update:page="page = $event"
          @update:page-size="pageSize = $event"
          @update:sort="sort = $event"
          @row-click="openDetail"
        >
          <template #filters>
            <TransactionFilterFields
              v-model:direction="directionFilter"
              v-model:status="statusFilter"
              v-model:fund-id="fundFilter"
              v-model:date-range="dateRange"
              :funds="funds"
              inline
            />
          </template>

          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-44"
              label="Cari nomor bukti atau uraian"
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="transactions-mobile-filter"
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
              label="Cari nomor bukti atau uraian"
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
                  ? 'Tidak ada transaksi kas yang cocok dengan filter saat ini.'
                  : 'Belum ada transaksi kas harian. Gunakan tombol Tambah untuk mencatat pemasukan atau pengeluaran.'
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
      </CardContent>
      <CardFooter plain />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Transaksi Kas"
      description="Saring daftar transaksi berdasarkan arah, status, pos dana, dan tanggal."
      @reset="resetFilters"
    >
      <TransactionFilterFields
        v-model:direction="directionFilter"
        v-model:status="statusFilter"
        v-model:fund-id="fundFilter"
        v-model:date-range="dateRange"
        :funds="funds"
      />
    </FinanceFilterDialog>

    <TransactionDetailDialog
      v-model:open="detailOpen"
      :transaction="detailTx"
      :cash-accounts-by-id="cashAccountsById"
      :funds-by-id="fundsById"
      :can-create="canCreate"
      :can-submit="canSubmit"
      :can-void="canVoid"
      :submitting="submitMutation.isPending.value"
      :uploading-proof="uploadProofMutation.isPending.value"
      @submit="handleSubmitRow"
      @void="openVoid"
      @download-proof="(tx) => void downloadProof(tx)"
      @upload-proof="(payload) => uploadProofMutation.mutate(payload)"
    />

    <VoidReasonDialog
      :open="voidTarget !== null"
      title="Batalkan Transaksi Kas"
      :document-number="voidTarget?.documentNumber"
      :submitting="voidMutation.isPending.value"
      :error-message="voidError"
      @update:open="(val) => val || (voidTarget = null)"
      @submit="handleVoid"
    />
  </div>
</template>
