<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Filter } from '@lucide/vue'
import {
  DataTable,
  DataTableEmpty,
  DateRangePicker,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import {
  extractFinanceError,
  extractFinanceErrorCode,
} from '../../shared/format'
import type { CashTransactionItem } from '../../shared/types'
import ApprovalDetailCard from '../components/ApprovalDetailCard.vue'
import RejectTransactionDialog from '../components/RejectTransactionDialog.vue'
import { createApprovalColumns } from '../components/approvalColumns'
import { useApprovals } from '../composables/useApprovals'

const {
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

const rejectTarget = ref<CashTransactionItem | null>(null)
const rejectError = ref<string | null>(null)
const overBudgetTarget = ref<CashTransactionItem | null>(null)
const filterOpen = ref(false)

const fundFilterId = useId()
const dateFilterId = useId()
const mobileFundFilterId = useId()
const mobileDateFilterId = useId()

async function approveItem(tx: CashTransactionItem, confirmOverBudget = false) {
  try {
    await approveMutation.mutateAsync({ id: tx.id, confirmOverBudget })
    overBudgetTarget.value = null
  } catch (error: unknown) {
    if (
      extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
    ) {
      overBudgetTarget.value = tx
    }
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
    onView: (tx) => {
      selectedId.value = tx.id
    },
    onApprove: (tx) => {
      void approveItem(tx)
    },
    onReject: openReject,
  }),
)
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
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
      @row-click="selectedId = $event.id"
    >
      <template #filters>
        <FloatingLabelField
          label="Pos Dana"
          :for="fundFilterId"
          class="w-fit min-w-36"
          floating
        >
          <Select v-model="fundFilter">
            <SelectTrigger
              :id="fundFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Pos</SelectItem>
              <SelectItem
                v-for="fund in funds"
                :key="fund.id"
                :value="fund.id"
              >
                {{ fund.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Tanggal"
          :for="dateFilterId"
          class="w-fit min-w-44"
          floating
        >
          <DateRangePicker
            :id="dateFilterId"
            v-model="dateRange"
          />
        </FloatingLabelField>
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

    <ApprovalDetailCard
      v-if="selectedTransaction"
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
      <FloatingLabelField
        label="Pos Dana"
        :for="mobileFundFilterId"
        floating
      >
        <Select v-model="fundFilter">
          <SelectTrigger
            :id="mobileFundFilterId"
            class="w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Pos</SelectItem>
            <SelectItem
              v-for="fund in funds"
              :key="fund.id"
              :value="fund.id"
            >
              {{ fund.name }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>

      <FloatingLabelField
        label="Rentang Tanggal"
        :for="mobileDateFilterId"
        floating
      >
        <DateRangePicker
          :id="mobileDateFilterId"
          v-model="dateRange"
        />
      </FloatingLabelField>
    </FinanceFilterDialog>

    <RejectTransactionDialog
      :open="rejectTarget !== null"
      :document-number="rejectTarget?.documentNumber"
      :submitting="rejectMutation.isPending.value"
      :error-message="rejectError"
      @update:open="(val) => val || (rejectTarget = null)"
      @submit="handleReject"
    />

    <AlertDialog
      :open="overBudgetTarget !== null"
      @update:open="(val) => val || (overBudgetTarget = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Konfirmasi Melebihi Anggaran</AlertDialogTitle>
          <AlertDialogDescription>
            Pengajuan {{ overBudgetTarget?.documentNumber }} melebihi batas
            anggaran. Tetap setujui pengeluaran ini?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="approveMutation.isPending.value"
            @click="overBudgetTarget = null"
          >
            Batal
          </Button>
          <Button
            type="button"
            :disabled="approveMutation.isPending.value"
            @click="
              () => overBudgetTarget && void approveItem(overBudgetTarget, true)
            "
          >
            Tetap Setujui
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
