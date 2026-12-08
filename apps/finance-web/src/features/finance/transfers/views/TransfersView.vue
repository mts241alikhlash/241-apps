<script setup lang="ts">
import { computed, ref } from 'vue'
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
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import { extractFinanceError, isOperationalFund } from '../../shared/format'
import type {
  CreateCashTransferPayload,
  CreateFundTransferPayload,
} from '../../shared/types'
import CashTransferFormDialog from '../components/CashTransferFormDialog.vue'
import FundTransferFormDialog from '../components/FundTransferFormDialog.vue'
import TransferTabPanel from '../components/TransferTabPanel.vue'
import {
  createCashTransferColumns,
  createFundTransferColumns,
} from '../components/transferColumns'
import { useTransfers } from '../composables/useTransfers'

const {
  canReadCashTransfers,
  canCreateCashTransfer,
  canVoidCashTransfer,
  canReadFundTransfers,
  canManageFundTransfer,
  cashPage,
  cashPageSize,
  cashSort,
  cashStatus,
  cashCashFilter,
  cashFundFilter,
  cashDateRange,
  cashTransfers,
  cashTotalItems,
  cashPending,
  cashError,
  refetchCash,
  fundPage,
  fundPageSize,
  fundSort,
  fundStatus,
  fundCashFilter,
  fundFundFilter,
  fundDateRange,
  fundTransfers,
  fundTotalItems,
  fundPending,
  fundError,
  refetchFund,
  cashAccounts,
  funds,
  createCashTransferMutation,
  voidCashTransferMutation,
  createFundTransferMutation,
  voidFundTransferMutation,
} = useTransfers()

const activeTab = ref(
  !canReadCashTransfers.value && canReadFundTransfers.value ? 'fund' : 'cash',
)

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)
const fundsById = computed(
  () => new Map(funds.value.map((item) => [item.id, item])),
)
const operationalFunds = computed(() => funds.value.filter(isOperationalFund))

const cashDialogOpen = ref(false)
const cashFormError = ref<string | null>(null)

const fundDialogOpen = ref(false)
const fundFormError = ref<string | null>(null)

const voidTarget = ref<{
  kind: 'cash' | 'fund'
  id: string
  documentNumber: string
} | null>(null)
const voidError = ref<string | null>(null)

function openCashDialog() {
  cashFormError.value = null
  cashDialogOpen.value = true
}

function openFundDialog() {
  fundFormError.value = null
  fundDialogOpen.value = true
}

async function handleCreateCashTransfer(payload: CreateCashTransferPayload) {
  cashFormError.value = null
  try {
    await createCashTransferMutation.mutateAsync(payload)
    cashDialogOpen.value = false
  } catch (error: unknown) {
    cashFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan pindah kas.',
    )
  }
}

async function handleCreateFundTransfer(payload: CreateFundTransferPayload) {
  fundFormError.value = null
  try {
    await createFundTransferMutation.mutateAsync(payload)
    fundDialogOpen.value = false
  } catch (error: unknown) {
    fundFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan pindah pos.',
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
    if (voidTarget.value.kind === 'cash') {
      await voidCashTransferMutation.mutateAsync({
        id: voidTarget.value.id,
        voidReason: payload.voidReason,
        reversalDate: payload.reversalDate,
      })
    } else {
      await voidFundTransferMutation.mutateAsync({
        id: voidTarget.value.id,
        voidReason: payload.voidReason,
        reversalDate: payload.reversalDate,
      })
    }
    voidTarget.value = null
  } catch (error: unknown) {
    voidError.value = extractFinanceError(error, 'Gagal membatalkan transfer.')
  }
}

const cashColumns = computed(() =>
  createCashTransferColumns({
    cashAccountsById: cashAccountsById.value,
    fundsById: fundsById.value,
    canVoid: canVoidCashTransfer.value,
    onVoid: (row) => {
      voidError.value = null
      voidTarget.value = {
        kind: 'cash',
        id: row.id,
        documentNumber: row.documentNumber,
      }
    },
  }),
)

const fundColumns = computed(() =>
  createFundTransferColumns({
    cashAccountsById: cashAccountsById.value,
    fundsById: fundsById.value,
    canVoid: canManageFundTransfer.value,
    onVoid: (row) => {
      voidError.value = null
      voidTarget.value = {
        kind: 'fund',
        id: row.id,
        documentNumber: row.documentNumber,
      }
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
        <CardTitle size="lg">Pindah Kas &amp; Pos</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Tabs
          v-model="activeTab"
          class="shrink-0"
        >
          <TabsList>
            <TabsTrigger value="cash">Pindah Kas</TabsTrigger>
            <TabsTrigger value="fund">Pindah Pos</TabsTrigger>
          </TabsList>

          <TabsContent
            value="cash"
            class="pt-4"
          >
            <TransferTabPanel
              v-model:page="cashPage"
              v-model:page-size="cashPageSize"
              v-model:sort="cashSort"
              v-model:status-filter="cashStatus"
              v-model:cash-account-filter="cashCashFilter"
              v-model:fund-filter="cashFundFilter"
              v-model:date-range="cashDateRange"
              title="Pindah Kas"
              item-label="pindah kas"
              empty-message="Belum ada catatan pindah kas antar rekening."
              error-title="Gagal memuat daftar pindah kas"
              mobile-filter-test-id="cash-transfers-mobile-filter"
              add-test-id="add-cash-transfer-button"
              :columns="cashColumns"
              :rows="cashTransfers"
              :total-items="cashTotalItems"
              :is-loading="cashPending"
              :is-error="cashError"
              :can-read="canReadCashTransfers"
              no-read-message="Anda belum memiliki izin membaca daftar pindah kas (finance-transactions.read)."
              :can-add="canCreateCashTransfer"
              :cash-accounts="cashAccounts"
              :funds="funds"
              @add="openCashDialog"
              @retry="() => void refetchCash()"
            />
          </TabsContent>

          <TabsContent
            value="fund"
            class="pt-4"
          >
            <TransferTabPanel
              v-model:page="fundPage"
              v-model:page-size="fundPageSize"
              v-model:sort="fundSort"
              v-model:status-filter="fundStatus"
              v-model:cash-account-filter="fundCashFilter"
              v-model:fund-filter="fundFundFilter"
              v-model:date-range="fundDateRange"
              title="Pindah Pos"
              item-label="pindah pos"
              empty-message="Belum ada catatan pindah pos dana operasional."
              error-title="Gagal memuat daftar pindah pos"
              mobile-filter-test-id="fund-transfers-mobile-filter"
              add-test-id="add-fund-transfer-button"
              :columns="fundColumns"
              :rows="fundTransfers"
              :total-items="fundTotalItems"
              :is-loading="fundPending"
              :is-error="fundError"
              :can-read="canReadFundTransfers"
              no-read-message="Anda belum memiliki izin membaca daftar pindah pos (finance-fund-transfers.read)."
              :can-add="canManageFundTransfer"
              :cash-accounts="cashAccounts"
              :funds="operationalFunds"
              @add="openFundDialog"
              @retry="() => void refetchFund()"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

    <CashTransferFormDialog
      v-model:open="cashDialogOpen"
      :cash-accounts="cashAccounts"
      :funds="funds"
      :submitting="createCashTransferMutation.isPending.value"
      :error-message="cashFormError"
      @submit="handleCreateCashTransfer"
    />

    <FundTransferFormDialog
      v-model:open="fundDialogOpen"
      :cash-accounts="cashAccounts"
      :funds="funds"
      :submitting="createFundTransferMutation.isPending.value"
      :error-message="fundFormError"
      @submit="handleCreateFundTransfer"
    />

    <VoidReasonDialog
      :open="voidTarget !== null"
      :title="
        voidTarget?.kind === 'cash'
          ? 'Batalkan Pindah Kas'
          : 'Batalkan Pindah Pos'
      "
      :confirm-label="
        voidTarget?.kind === 'cash'
          ? 'Batalkan Pindah Kas'
          : 'Batalkan Pindah Pos'
      "
      :document-number="voidTarget?.documentNumber"
      :submitting="
        voidCashTransferMutation.isPending.value ||
        voidFundTransferMutation.isPending.value
      "
      :error-message="voidError"
      @update:open="(val) => val || (voidTarget = null)"
      @submit="handleVoid"
    />
  </div>
</template>
