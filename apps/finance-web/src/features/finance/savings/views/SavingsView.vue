<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowDownCircle, ArrowUpCircle, Filter } from '@lucide/vue'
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
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import { extractFinanceError, formatRupiah } from '../../shared/format'
import type {
  DepositSavingsPayload,
  StudentSavingsAccountItem,
  WithdrawSavingsPayload,
} from '../../shared/types'
import DepositDialog from '../components/DepositDialog.vue'
import { createSavingsAccountColumns } from '../components/savingsColumns'
import SavingsAccountFilterFields from '../components/SavingsAccountFilterFields.vue'
import WithdrawDialog from '../components/WithdrawDialog.vue'
import { useSavings } from '../composables/useSavings'

const router = useRouter()

const {
  canRead,
  canTransact,
  page,
  pageSize,
  sort,
  activeStatusFilter,
  search,
  activeFiltersCount,
  resetFilters,
  accounts,
  totalItems,
  totalSavingsLiability,
  isPending,
  isError,
  refetch,
  cashAccounts,
  students,
  depositMutation,
  withdrawMutation,
} = useSavings()

const accountsByUserId = computed(
  () => new Map(accounts.value.map((account) => [account.userId, account])),
)

const filterOpen = ref(false)
const depositOpen = ref(false)
const depositError = ref<string | null>(null)

const withdrawOpen = ref(false)
const withdrawError = ref<string | null>(null)

function openDeposit() {
  depositError.value = null
  depositOpen.value = true
}

function openWithdraw() {
  withdrawError.value = null
  withdrawOpen.value = true
}

function openDetail(row: StudentSavingsAccountItem) {
  void router.push(`/savings/${row.userId}`)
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

const columns = computed(() =>
  createSavingsAccountColumns({
    onView: openDetail,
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
        <CardTitle size="lg">Tabungan Santri</CardTitle>
        <div
          v-if="canTransact"
          class="flex shrink-0 flex-wrap items-center gap-2"
        >
          <Button
            type="button"
            data-testid="savings-deposit-button"
            @click="openDeposit"
          >
            <ArrowDownCircle aria-hidden="true" />
            Setor
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="savings-withdraw-button"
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
          class="shrink-0"
          data-testid="savings-no-read-alert"
        >
          <AlertTitle>Akses daftar tabungan tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar rekening tabungan santri
            (finance-savings.read).
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat data tabungan santri</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span
              >Terjadi gangguan saat mengambil daftar rekening tabungan
              santri.</span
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

        <template v-else>
          <Card
            gap="none"
            class="shrink-0"
            data-testid="total-savings-liability-card"
          >
            <CardHeader standard>
              <CardTitle size="md">Total Kewajiban Tabungan Santri</CardTitle>
            </CardHeader>
            <CardContent variant="standard">
              <Skeleton
                v-if="isPending"
                class="h-8 w-44"
                data-testid="total-savings-liability-skeleton"
              />
              <p
                v-else
                class="text-2xl font-semibold text-foreground tabular-nums"
              >
                {{ formatRupiah(totalSavingsLiability) }}
              </p>
              <p class="mt-1 text-control text-muted-foreground">
                Akumulasi saldo aktif seluruh rekening tabungan santri pada pos
                Tabungan (akun 2101).
              </p>
            </CardContent>
          </Card>

          <DataTable
            mobile="cards"
            :columns="columns"
            :data="accounts"
            :is-loading="isPending"
            :total-items="totalItems"
            :page="page"
            :page-size="pageSize"
            :sort="sort"
            item-label="rekening tabungan"
            @update:page="page = $event"
            @update:page-size="pageSize = $event"
            @update:sort="sort = $event"
            @row-click="openDetail"
          >
            <template #filters>
              <SavingsAccountFilterFields
                v-model:active-status="activeStatusFilter"
                inline
              />
            </template>

            <template #header-right>
              <SearchInput
                v-model="search"
                class="sm:w-44"
                label="Cari nama atau NIS santri"
              />
            </template>

            <template #mobile-filter>
              <Button
                type="button"
                variant="outline"
                class="relative shrink-0"
                data-testid="savings-mobile-filter"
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
                label="Cari nama atau NIS santri"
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
                    ? 'Tidak ada rekening tabungan yang cocok dengan filter saat ini.'
                    : 'Belum ada rekening tabungan santri. Gunakan tombol Setor untuk mencatat setoran pertama.'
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
        </template>
      </CardContent>
      <CardFooter plain />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Tabungan Santri"
      description="Saring daftar rekening tabungan berdasarkan status aktif rekening."
      @reset="resetFilters"
    >
      <SavingsAccountFilterFields v-model:active-status="activeStatusFilter" />
    </FinanceFilterDialog>

    <DepositDialog
      v-model:open="depositOpen"
      :students="students"
      :cash-accounts="cashAccounts"
      :submitting="depositMutation.isPending.value"
      :error-message="depositError"
      @submit="handleDeposit"
    />

    <WithdrawDialog
      v-model:open="withdrawOpen"
      :students="students"
      :accounts-by-user-id="accountsByUserId"
      :cash-accounts="cashAccounts"
      :can-read-savings="canRead"
      :submitting="withdrawMutation.isPending.value"
      :error-message="withdrawError"
      @submit="handleWithdraw"
    />
  </div>
</template>
