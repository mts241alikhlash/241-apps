<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { formatRupiah } from '../../shared/format'
import DashboardBudgetCard from '../components/DashboardBudgetCard.vue'
import DashboardCashSummaryCard from '../components/DashboardCashSummaryCard.vue'
import DashboardFundsCard from '../components/DashboardFundsCard.vue'
import DashboardMonthlyFlowsCard from '../components/DashboardMonthlyFlowsCard.vue'
import DashboardPendingApprovalsAlert from '../components/DashboardPendingApprovalsAlert.vue'
import { useFinanceDashboard } from '../composables/useFinanceDashboard'

const {
  canViewApprovals,
  canViewBudgets,
  dashboard,
  isPending,
  isError,
  refetch,
} = useFinanceDashboard()
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div
      v-if="isPending"
      class="space-y-4"
      data-testid="dashboard-loading"
    >
      <Card gap="none">
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <Skeleton class="h-4 w-36" />
          <Skeleton class="h-8 w-56" />
        </CardContent>
      </Card>
      <div class="grid gap-4 md:grid-cols-3">
        <Card
          v-for="n in 3"
          :key="n"
          gap="none"
        >
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-4 w-36" />
            <Skeleton class="h-8 w-44" />
          </CardContent>
        </Card>
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <Card gap="none">
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-12 w-full" />
          </CardContent>
        </Card>
        <Card gap="none">
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat ringkasan keuangan</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>
          Terjadi gangguan saat mengambil saldo kas dan arus kas bulanan.
        </span>
        <Button
          type="button"
          variant="outline"
          data-testid="dashboard-retry"
          @click="() => void refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="dashboard">
      <div
        class="grid gap-4"
        :class="canViewApprovals ? 'lg:grid-cols-[1.2fr_1fr]' : ''"
      >
        <Card gap="none">
          <CardHeader standard>
            <CardTitle size="md">Total Saldo Kas &amp; Bank</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <p class="text-2xl font-semibold text-foreground tabular-nums">
              {{ formatRupiah(dashboard.totalCashBalance) }}
            </p>
            <p
              class="mt-1 text-control font-medium text-foreground tabular-nums"
            >
              Total Pos: {{ formatRupiah(dashboard.totalFundCashBalance) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Akumulasi saldo buku seluruh akun kas tunai dan rekening bank
              aktif maupun historis.
            </p>
          </CardContent>
        </Card>

        <DashboardPendingApprovalsAlert
          v-if="canViewApprovals"
          :pending-approval-count="dashboard.pendingApprovalCount"
        />
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card
          gap="none"
          data-testid="dashboard-total-receivables-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Total Piutang (Tagihan Terbuka)</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <p class="text-2xl font-semibold text-foreground tabular-nums">
              {{ formatRupiah(dashboard.totalReceivables) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Akumulasi sisa tagihan santri dan pendaftar PSB yang masih
              terbuka.
            </p>
          </CardContent>
        </Card>

        <Card
          gap="none"
          data-testid="dashboard-overdue-receivables-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Piutang Jatuh Tempo</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <p
              class="text-2xl font-semibold tabular-nums"
              :class="
                dashboard.overdueReceivables > 0
                  ? 'text-destructive'
                  : 'text-foreground'
              "
            >
              {{ formatRupiah(dashboard.overdueReceivables) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Bagian piutang terbuka yang telah melewati tanggal jatuh tempo.
            </p>
          </CardContent>
        </Card>

        <Card
          gap="none"
          data-testid="dashboard-savings-liability-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Total Titipan Tabungan</CardTitle>
          </CardHeader>
          <CardContent variant="standard">
            <p class="text-2xl font-semibold text-foreground tabular-nums">
              {{ formatRupiah(dashboard.totalSavingsLiability) }}
            </p>
            <p class="mt-1 text-control text-muted-foreground">
              Total saldo aktif rekening tabungan santri yang dikelola pada pos
              Tabungan.
            </p>
          </CardContent>
        </Card>

        <DashboardBudgetCard
          :active-budget-absorption-percent="
            dashboard.activeBudgetAbsorptionPercent
          "
          :over-budget-categories-count="dashboard.overBudgetCategoriesCount"
          :can-view-budgets="canViewBudgets"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <DashboardCashSummaryCard :cash-accounts="dashboard.cashAccounts" />
        <DashboardFundsCard :funds="dashboard.funds" />
      </div>

      <DashboardMonthlyFlowsCard :monthly-series="dashboard.monthlySeries" />
    </template>
  </div>
</template>
