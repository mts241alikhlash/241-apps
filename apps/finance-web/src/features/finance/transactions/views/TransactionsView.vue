<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Filter, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { fundsService } from '../../settings/services/fundsService'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import {
  extractFinanceError,
  extractFinanceErrorCode,
  extractOverBudgetDetails,
  type OverBudgetDetails,
} from '../../shared/format'
import type {
  CashTransactionItem,
  CreateCashTransactionPayload,
  UpdateCashTransactionPayload,
} from '../../shared/types'
import OverBudgetConfirmDialog from '../components/OverBudgetConfirmDialog.vue'
import TransactionDetailDialog from '../components/TransactionDetailDialog.vue'
import TransactionFilterFields from '../components/TransactionFilterFields.vue'
import TransactionFormDialog from '../components/TransactionFormDialog.vue'
import { createTransactionColumns } from '../components/transactionColumns'
import { useTransactions } from '../composables/useTransactions'

const {
  canRead,
  canCreate,
  canSubmit,
  canApprove,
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
  createMutation,
  updateMutation,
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

const formOpen = ref(false)
const editingTx = ref<CashTransactionItem | null>(null)
const formError = ref<string | null>(null)
const overBudgetRequired = ref(false)
const overBudgetCreateState = ref<{
  payload: CreateCashTransactionPayload
  proofFile: File | null
  details: OverBudgetDetails
} | null>(null)

const overBudgetCategoriesQuery = useQuery({
  queryKey: computed(() => [
    'finance',
    'categories',
    overBudgetCreateState.value?.payload.fundId ?? '',
  ]),
  queryFn: () =>
    fundsService.listCategories(
      overBudgetCreateState.value?.payload.fundId ?? '',
    ),
  enabled: computed(() => Boolean(overBudgetCreateState.value?.payload.fundId)),
})

const overBudgetFundName = computed(() => {
  const fundId = overBudgetCreateState.value?.payload.fundId
  if (!fundId) return null
  return fundsById.value.get(fundId)?.name ?? null
})

const overBudgetCategoryName = computed(() => {
  const categoryId = overBudgetCreateState.value?.payload.categoryId
  if (!categoryId) return null
  return (
    overBudgetCategoriesQuery.data.value?.find((cat) => cat.id === categoryId)
      ?.name ?? null
  )
})

const detailOpen = ref(false)
const detailTxId = ref<string | null>(null)
const detailTx = computed(
  () => transactions.value.find((item) => item.id === detailTxId.value) ?? null,
)

const voidTarget = ref<CashTransactionItem | null>(null)
const voidError = ref<string | null>(null)
const filterOpen = ref(false)

function openCreate() {
  editingTx.value = null
  formError.value = null
  overBudgetRequired.value = false
  overBudgetCreateState.value = null
  formOpen.value = true
}

function openEdit(tx: CashTransactionItem) {
  editingTx.value = tx
  formError.value = null
  overBudgetRequired.value = false
  overBudgetCreateState.value = null
  formOpen.value = true
}

function openDetail(tx: CashTransactionItem) {
  detailTxId.value = tx.id
  detailOpen.value = true
}

function openVoid(tx: CashTransactionItem) {
  voidError.value = null
  voidTarget.value = tx
}

async function handleCreate(payload: {
  data: CreateCashTransactionPayload
  proofFile: File | null
}) {
  formError.value = null
  try {
    await createMutation.mutateAsync({
      payload: payload.data,
      proofFile: payload.proofFile,
    })
    formOpen.value = false
    overBudgetRequired.value = false
    overBudgetCreateState.value = null
  } catch (error: unknown) {
    if (
      extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
    ) {
      overBudgetRequired.value = true
      overBudgetCreateState.value = {
        payload: payload.data,
        proofFile: payload.proofFile,
        details: extractOverBudgetDetails(error, payload.data.amount),
      }
    } else {
      overBudgetRequired.value = false
      overBudgetCreateState.value = null
    }
    formError.value = extractFinanceError(
      error,
      'Gagal menyimpan transaksi kas.',
    )
  }
}

async function handleConfirmOverBudgetCreate() {
  const pending = overBudgetCreateState.value
  if (!pending) return
  formError.value = null
  try {
    await createMutation.mutateAsync({
      payload: { ...pending.payload, confirmOverBudget: true },
      proofFile: pending.proofFile,
    })
    overBudgetCreateState.value = null
    overBudgetRequired.value = false
    formOpen.value = false
  } catch (error: unknown) {
    overBudgetCreateState.value = null
    formError.value = extractFinanceError(
      error,
      'Gagal menyimpan transaksi kas.',
    )
  }
}

async function handleUpdate(payload: {
  id: string
  data: UpdateCashTransactionPayload
  proofFile: File | null
}) {
  formError.value = null
  try {
    await updateMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
      proofFile: payload.proofFile,
    })
    formOpen.value = false
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal memperbarui transaksi kas.',
    )
  }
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
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div
      v-if="!canRead"
      class="space-y-3"
    >
      <div v-if="canCreate">
        <Button
          type="button"
          data-testid="add-transaction-button"
          @click="openCreate"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </div>
      <Alert data-testid="transactions-no-read-alert">
        <AlertTitle>Akses daftar transaksi tidak tersedia</AlertTitle>
        <AlertDescription>
          Anda belum memiliki izin membaca daftar kas harian
          (finance-transactions.read).
        </AlertDescription>
      </Alert>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat transaksi kas</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span
          >Terjadi gangguan saat mengambil daftar transaksi kas harian.</span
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

      <template #header-left>
        <Button
          v-if="canCreate"
          type="button"
          data-testid="add-transaction-button"
          @click="openCreate"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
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

    <TransactionFormDialog
      v-model:open="formOpen"
      :editing="editingTx"
      :cash-accounts="cashAccounts"
      :funds="funds"
      :can-submit="canSubmit"
      :can-approve="canApprove"
      :submitting="
        createMutation.isPending.value || updateMutation.isPending.value
      "
      :error-message="formError"
      :over-budget-required="overBudgetRequired"
      @create="handleCreate"
      @update="handleUpdate"
    />

    <OverBudgetConfirmDialog
      :open="overBudgetCreateState !== null"
      :fund-name="overBudgetFundName"
      :category-name="overBudgetCategoryName"
      :details="overBudgetCreateState?.details ?? null"
      :submitting="createMutation.isPending.value"
      @update:open="(val) => val || (overBudgetCreateState = null)"
      @confirm="() => void handleConfirmOverBudgetCreate()"
    />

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
