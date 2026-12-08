<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Filter } from '@lucide/vue'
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
import { fundsService } from '../../settings/services/fundsService'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import {
  extractFinanceError,
  extractFinanceErrorCode,
  extractOverBudgetDetails,
  type OverBudgetDetails,
} from '../../shared/format'
import type { CashTransactionItem } from '../../shared/types'
import ApprovalDetailDialog from '../components/ApprovalDetailDialog.vue'
import ApprovalFilterFields from '../components/ApprovalFilterFields.vue'
import OverBudgetConfirmDialog from '../components/OverBudgetConfirmDialog.vue'
import RejectTransactionDialog from '../components/RejectTransactionDialog.vue'
import { createApprovalColumns } from '../components/approvalColumns'
import { useApprovals } from '../composables/useApprovals'

const {
  canRead,
  page,
  pageSize,
  sort,
  fundFilter,
  dateRange,
  search,
  activeFiltersCount,
  resetFilters,
  items,
  totalItems,
  isPending,
  isError,
  refetch,
  cashAccounts,
  funds,
  selectedId,
  selectedTransaction,
  approveMutation,
  rejectMutation,
  downloadProof,
} = useApprovals()

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)
const fundsById = computed(
  () => new Map(funds.value.map((item) => [item.id, item])),
)

const detailOpen = ref(false)
const rejectTarget = ref<CashTransactionItem | null>(null)
const rejectError = ref<string | null>(null)
const overBudgetState = ref<{
  tx: CashTransactionItem
  details: OverBudgetDetails
} | null>(null)
const filterOpen = ref(false)

const overBudgetCategoriesQuery = useQuery({
  queryKey: computed(() => [
    'finance',
    'categories',
    overBudgetState.value?.tx.fundId ?? '',
  ]),
  queryFn: () =>
    fundsService.listCategories(overBudgetState.value?.tx.fundId ?? ''),
  enabled: computed(() => Boolean(overBudgetState.value?.tx.fundId)),
})

const overBudgetFundName = computed(() => {
  const fundId = overBudgetState.value?.tx.fundId
  if (!fundId) return null
  return fundsById.value.get(fundId)?.name ?? null
})

const overBudgetCategoryName = computed(() => {
  const categoryId = overBudgetState.value?.tx.categoryId
  if (!categoryId) return null
  return (
    overBudgetCategoriesQuery.data.value?.find((cat) => cat.id === categoryId)
      ?.name ?? null
  )
})

function openDetail(tx: CashTransactionItem) {
  selectedId.value = tx.id
  detailOpen.value = true
}

async function approveItem(tx: CashTransactionItem, confirmOverBudget = false) {
  try {
    await approveMutation.mutateAsync({ id: tx.id, confirmOverBudget })
    overBudgetState.value = null
    detailOpen.value = false
  } catch (error: unknown) {
    if (
      extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
    ) {
      overBudgetState.value = {
        tx,
        details: extractOverBudgetDetails(error, tx.amount),
      }
      return
    }
    overBudgetState.value = null
  }
}

function openReject(tx: CashTransactionItem) {
  rejectError.value = null
  rejectTarget.value = tx
}

async function handleReject(rejectionReason: string) {
  if (!rejectTarget.value) return
  rejectError.value = null
  try {
    await rejectMutation.mutateAsync({
      id: rejectTarget.value.id,
      rejectionReason,
    })
    rejectTarget.value = null
    detailOpen.value = false
  } catch (error: unknown) {
    rejectError.value = extractFinanceError(
      error,
      'Gagal menolak pengajuan pengeluaran.',
    )
  }
}

const columns = computed(() =>
  createApprovalColumns({
    fundsById: fundsById.value,
    onView: openDetail,
    onApprove: (tx) => {
      void approveItem(tx)
    },
    onReject: openReject,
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
        <CardTitle size="lg">Persetujuan Keluar</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
          data-testid="approvals-no-read-alert"
        >
          <AlertTitle>Akses antrean persetujuan tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar transaksi kas
            (finance-transactions.read).
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat antrean persetujuan</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Daftar pengajuan pengeluaran kas gagal diambil.</span>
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
          :data="items"
          :is-loading="isPending"
          :total-items="totalItems"
          :page="page"
          :page-size="pageSize"
          :sort="sort"
          item-label="pengajuan"
          @update:page="page = $event"
          @update:page-size="pageSize = $event"
          @update:sort="sort = $event"
          @row-click="openDetail"
        >
          <template #filters>
            <ApprovalFilterFields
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
              data-testid="approvals-mobile-filter"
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
                  ? 'Tidak ada pengajuan yang cocok dengan filter.'
                  : 'Tidak ada pengajuan pengeluaran yang menunggu persetujuan.'
              "
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <ApprovalDetailDialog
      v-model:open="detailOpen"
      :transaction="selectedTransaction"
      :cash-accounts-by-id="cashAccountsById"
      :funds-by-id="fundsById"
      :approving="approveMutation.isPending.value"
      :rejecting="rejectMutation.isPending.value"
      @approve="(tx) => void approveItem(tx)"
      @reject="openReject"
      @download-proof="(tx) => void downloadProof(tx)"
    />

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Persetujuan"
      description="Saring antrean persetujuan pengeluaran berdasarkan pos dana dan tanggal."
      @reset="resetFilters"
    >
      <ApprovalFilterFields
        v-model:fund-id="fundFilter"
        v-model:date-range="dateRange"
        :funds="funds"
      />
    </FinanceFilterDialog>

    <RejectTransactionDialog
      :open="rejectTarget !== null"
      :document-number="rejectTarget?.documentNumber"
      :submitting="rejectMutation.isPending.value"
      :error-message="rejectError"
      @update:open="(val) => val || (rejectTarget = null)"
      @submit="handleReject"
    />

    <OverBudgetConfirmDialog
      :open="overBudgetState !== null"
      :document-number="overBudgetState?.tx.documentNumber"
      :fund-name="overBudgetFundName"
      :category-name="overBudgetCategoryName"
      :details="overBudgetState?.details ?? null"
      :submitting="approveMutation.isPending.value"
      @update:open="(val) => val || (overBudgetState = null)"
      @confirm="
        () => overBudgetState && void approveItem(overBudgetState.tx, true)
      "
    />
  </div>
</template>
