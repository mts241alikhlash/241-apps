<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDownCircle, ArrowUpCircle, Filter } from '@lucide/vue'
import { BackButton, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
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
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import { extractFinanceError, formatRupiah } from '../../shared/format'
import type {
  DepositSavingsPayload,
  StudentSavingsTransactionItem,
  WithdrawSavingsPayload,
} from '../../shared/types'
import DepositDialog from '../components/DepositDialog.vue'
import { createSavingsLedgerColumns } from '../components/savingsColumns'
import SavingsLedgerFilterFields from '../components/SavingsLedgerFilterFields.vue'
import SavingsSlipPrintDialog from '../components/SavingsSlipPrintDialog.vue'
import WithdrawDialog from '../components/WithdrawDialog.vue'
import { useStudentSavingsDetail } from '../composables/useStudentSavingsDetail'

const route = useRoute()
const router = useRouter()

const userId = computed(() => String(route.params.userId ?? ''))

const {
  canRead,
  canTransact,
  canVoid,
  page,
  pageSize,
  sort,
  typeFilter,
  statusFilter,
  dateRange,
  activeFiltersCount,
  resetFilters,
  accountMeta,
  transactions,
  totalItems,
  isPending,
  isFetching,
  isError,
  refetch,
  cashAccounts,
  depositMutation,
  withdrawMutation,
  voidMutation,
} = useStudentSavingsDetail(userId)

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)

const studentTitle = computed(
  () =>
    accountMeta.value?.studentName ||
    accountMeta.value?.studentNis ||
    'Detail Tabungan Santri',
)

const fixedStudentLabel = computed(() => {
  const name = accountMeta.value?.studentName
  const nis = accountMeta.value?.studentNis
  if (name && nis) return `${name} (${nis})`
  return name || nis || userId.value
})

useBreadcrumbs(() => {
  if (!accountMeta.value) return undefined
  return [
    { title: 'Tagihan & Tabungan', href: '#' },
    { title: 'Tabungan Santri', href: '/savings' },
    { title: studentTitle.value },
  ]
})

const filterOpen = ref(false)
const depositOpen = ref(false)
const depositError = ref<string | null>(null)

const withdrawOpen = ref(false)
const withdrawError = ref<string | null>(null)

const slipTarget = ref<StudentSavingsTransactionItem | null>(null)
const slipOpen = ref(false)

const voidTarget = ref<StudentSavingsTransactionItem | null>(null)
const voidError = ref<string | null>(null)

function openDeposit() {
  depositError.value = null
  depositOpen.value = true
}

function openWithdraw() {
  withdrawError.value = null
  withdrawOpen.value = true
}

function openSlip(tx: StudentSavingsTransactionItem) {
  slipTarget.value = tx
  slipOpen.value = true
}

function openVoid(tx: StudentSavingsTransactionItem) {
  voidError.value = null
  voidTarget.value = tx
}

async function handleDeposit(payload: DepositSavingsPayload) {
  depositError.value = null
  try {
    await depositMutation.mutateAsync(payload)
    depositOpen.value = false
  } catch (error: unknown) {
    depositError.value = extractFinanceError(
      error,
      'Gagal mencatat setoran tabungan.',
    )
  }
}

async function handleWithdraw(payload: WithdrawSavingsPayload) {
  withdrawError.value = null
  try {
    await withdrawMutation.mutateAsync(payload)
    withdrawOpen.value = false
  } catch (error: unknown) {
    withdrawError.value = extractFinanceError(
      error,
      'Gagal mencatat penarikan tabungan.',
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
      'Gagal membatalkan mutasi tabungan.',
    )
  }
}

const columns = computed(() =>
  createSavingsLedgerColumns({
    cashAccountsById: cashAccountsById.value,
    canVoid: canVoid.value,
    onPrintSlip: openSlip,
    onVoid: openVoid,
  }),
)

const emptyAccountsMap = new Map()
</script>

<template>
  <div
    class="flex min-h-0 flex-1 flex-col"
    data-testid="savings-detail-view"
  >
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            label="Kembali ke tabungan"
            @click="void router.push('/savings')"
          />
          <CardTitle size="lg">{{ studentTitle }}</CardTitle>
        </div>

        <div
          v-if="canTransact && accountMeta"
          class="flex shrink-0 flex-wrap items-center gap-2"
        >
          <Button
            type="button"
            data-testid="detail-deposit-button"
            @click="openDeposit"
          >
            <ArrowDownCircle aria-hidden="true" />
            Setor
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="detail-withdraw-button"
            @click="openWithdraw"
          >
            <ArrowUpCircle aria-hidden="true" />
            Tarik
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Akses detail tabungan ditolak</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span
              >Anda memerlukan izin finance-savings.read untuk melihat mutasi
              tabungan santri.</span
            >
            <Button
              type="button"
              variant="outline"
              @click="void router.push('/savings')"
            >
              Kembali ke Tabungan
            </Button>
          </AlertDescription>
        </Alert>

        <div
          v-else-if="isPending"
          class="shrink-0 space-y-3"
        >
          <Skeleton class="h-20 w-full" />
          <Skeleton class="h-48 w-full" />
        </div>

        <Alert
          v-else-if="isError && !accountMeta"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat detail tabungan santri</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span
              >Data rekening tabungan santri tidak ditemukan atau gagal
              diambil.</span
            >
            <div class="flex gap-2">
              <Button
                type="button"
                variant="outline"
                @click="void router.push('/savings')"
              >
                Kembali ke Tabungan
              </Button>
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                Muat Ulang
              </Button>
            </div>
          </AlertDescription>
        </Alert>

        <template v-else-if="accountMeta">
          <Alert
            v-if="isError"
            variant="destructive"
            role="alert"
            class="shrink-0"
          >
            <AlertTitle>Gagal memperbarui daftar mutasi tabungan</AlertTitle>
            <AlertDescription
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span>Terjadi gangguan saat menyaring atau memuat mutasi.</span>
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                Muat Ulang
              </Button>
            </AlertDescription>
          </Alert>

          <dl
            data-testid="savings-account-summary"
            class="flex shrink-0 flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">NIS</dt>
              <dd class="font-medium tabular-nums">
                {{ accountMeta.studentNis || '-' }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Nama Santri</dt>
              <dd class="font-medium">
                {{ accountMeta.studentName || accountMeta.userId }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Status Rekening
              </dt>
              <dd>
                <Badge
                  :variant="accountMeta.isActive ? 'success' : 'secondary'"
                >
                  {{ accountMeta.isActive ? 'Aktif' : 'Nonaktif' }}
                </Badge>
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Saldo Saat Ini</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(accountMeta.currentBalance) }}
              </dd>
            </div>
          </dl>

          <DataTable
            mobile="cards"
            :columns="columns"
            :data="transactions"
            :is-loading="isFetching"
            :total-items="totalItems"
            :page="page"
            :page-size="pageSize"
            :sort="sort"
            item-label="mutasi tabungan"
            @update:page="page = $event"
            @update:page-size="pageSize = $event"
            @update:sort="sort = $event"
            @row-click="openSlip"
          >
            <template #filters>
              <SavingsLedgerFilterFields
                v-model:type="typeFilter"
                v-model:status="statusFilter"
                v-model:date-range="dateRange"
                inline
              />
            </template>

            <template #mobile-filter>
              <Button
                type="button"
                variant="outline"
                class="relative shrink-0"
                data-testid="savings-ledger-mobile-filter"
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
                    ? 'Tidak ada mutasi tabungan yang cocok dengan filter saat ini.'
                    : 'Belum ada riwayat mutasi tabungan untuk santri ini.'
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
        </template>
      </CardContent>
      <CardFooter plain />
    </Card>

    <template
      v-if="canRead && !isPending && !(isError && !accountMeta) && accountMeta"
    >
      <SavingsSlipPrintDialog
        v-model:open="slipOpen"
        :transaction="slipTarget"
        :student-name="accountMeta.studentName"
        :student-nis="accountMeta.studentNis"
        :cash-account-name="
          slipTarget
            ? (cashAccountsById.get(slipTarget.cashAccountId)?.name ?? null)
            : null
        "
      />

      <DepositDialog
        v-model:open="depositOpen"
        :students="[]"
        :cash-accounts="cashAccounts"
        :fixed-user-id="userId"
        :fixed-student-label="fixedStudentLabel"
        :submitting="depositMutation.isPending.value"
        :error-message="depositError"
        @submit="handleDeposit"
      />

      <WithdrawDialog
        v-model:open="withdrawOpen"
        :students="[]"
        :accounts-by-user-id="emptyAccountsMap"
        :cash-accounts="cashAccounts"
        :can-read-savings="canRead"
        :fixed-user-id="userId"
        :fixed-student-label="fixedStudentLabel"
        :fixed-balance="accountMeta.currentBalance"
        :submitting="withdrawMutation.isPending.value"
        :error-message="withdrawError"
        @submit="handleWithdraw"
      />

      <VoidReasonDialog
        :open="voidTarget !== null"
        title="Batalkan Mutasi Tabungan"
        confirm-label="Batalkan Mutasi"
        :document-number="voidTarget?.slipNumber"
        :submitting="voidMutation.isPending.value"
        :error-message="voidError"
        @update:open="(val) => val || (voidTarget = null)"
        @submit="handleVoid"
      />
    </template>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Mutasi Tabungan"
      description="Saring mutasi tabungan berdasarkan jenis, status, dan rentang tanggal."
      @reset="resetFilters"
    >
      <SavingsLedgerFilterFields
        v-model:type="typeFilter"
        v-model:status="statusFilter"
        v-model:date-range="dateRange"
      />
    </FinanceFilterDialog>
  </div>
</template>
