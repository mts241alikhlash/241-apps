<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  CheckCircle2,
  Download,
  GitBranchPlus,
  Pencil,
  Printer,
} from '@lucide/vue'
import { BackButton } from '@mts241alikhlash/ui'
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
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import ReportPrintHeader from '../../reports/components/ReportPrintHeader.vue'
import { usePrintReport } from '../../shared/composables/usePrintReport'
import {
  BUDGET_PLAN_STATUS_LABELS,
  BUDGET_PLAN_STATUS_VARIANTS,
  CATEGORY_DIRECTION_LABELS,
} from '../../shared/config'
import {
  extractFinanceError,
  formatAccountingDate,
  formatPercent,
  formatRupiah,
} from '../../shared/format'
import type { UpdateBudgetPlanPayload } from '../../shared/types'
import BudgetApproveDialog from '../components/BudgetApproveDialog.vue'
import BudgetPlanFormDialog from '../components/BudgetPlanFormDialog.vue'
import { useBudgetDetail } from '../composables/useBudgetDetail'

const route = useRoute()
const router = useRouter()
const { printReport } = usePrintReport()

const budgetId = computed(() => String(route.params.id ?? ''))

const {
  canRead,
  canManage,
  canApprove,
  canExport,
  plan,
  realization,
  isPending,
  isError,
  refetch,
  academicYears,
  funds,
  categories,
  updateMutation,
  approveMutation,
  reviseMutation,
  exportMutation,
} = useBudgetDetail(() => budgetId.value)

useBreadcrumbs(() => {
  if (!plan.value) return undefined
  return [
    { title: 'Akuntansi & Laporan', href: '#' },
    { title: 'Anggaran RAPBM', href: '/budgets' },
    { title: plan.value.name },
  ]
})

const editOpen = ref(false)
const editError = ref<string | null>(null)
const approveOpen = ref(false)

const academicYearName = computed(() => {
  if (!plan.value) return '-'
  return (
    academicYears.value.find((year) => year.id === plan.value?.academicYearId)
      ?.name ?? plan.value.academicYearId
  )
})

const inflowLines = computed(() =>
  (realization.value?.lines ?? []).filter(
    (line) => line.direction === 'INFLOW',
  ),
)

const outflowLines = computed(() =>
  (realization.value?.lines ?? []).filter(
    (line) => line.direction === 'OUTFLOW',
  ),
)

const unbudgetedLines = computed(() => realization.value?.unbudgetedLines ?? [])

function computeTotalPercent(realized: number, planned: number): number | null {
  if (planned <= 0) return null
  return Math.round((realized / planned) * 10_000) / 100
}

async function handleUpdate(id: string, payload: UpdateBudgetPlanPayload) {
  if (!id) return
  editError.value = null
  try {
    await updateMutation.mutateAsync(payload)
    editOpen.value = false
  } catch (error: unknown) {
    editError.value = extractFinanceError(
      error,
      'Gagal memperbarui rencana anggaran.',
    )
  }
}

async function handleConfirmApprove() {
  try {
    await approveMutation.mutateAsync()
    approveOpen.value = false
  } catch {
    return
  }
}

async function handleRevise() {
  try {
    const revised = await reviseMutation.mutateAsync()
    if (revised?.id) {
      void router.push(`/budgets/${revised.id}`)
    }
  } catch {
    return
  }
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader
        standard
        class="no-print"
      >
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            label="Kembali ke Anggaran RAPBM"
            @click="() => void router.push('/budgets')"
          />
          <CardTitle size="lg">
            {{ plan ? plan.name : 'Detail Anggaran RAPBM' }}
          </CardTitle>
        </div>

        <div
          v-if="canRead && plan && realization && !isError"
          class="flex shrink-0 flex-wrap items-center gap-2"
        >
          <Button
            v-if="canManage && plan.status === 'DRAFT'"
            type="button"
            variant="outline"
            data-testid="budget-edit-button"
            @click="editOpen = true"
          >
            <Pencil aria-hidden="true" />
            Edit Draf
          </Button>
          <Button
            v-if="canApprove && plan.status === 'DRAFT'"
            type="button"
            data-testid="budget-approve-button"
            @click="approveOpen = true"
          >
            <CheckCircle2 aria-hidden="true" />
            Setujui RAPBM
          </Button>
          <Button
            v-if="canManage && plan.status === 'APPROVED'"
            type="button"
            variant="outline"
            :disabled="reviseMutation.isPending.value"
            data-testid="budget-revise-button"
            @click="handleRevise"
          >
            <GitBranchPlus aria-hidden="true" />
            Buat Revisi Baru
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="print-budget-realization-button"
            @click="printReport"
          >
            <Printer aria-hidden="true" />
            Cetak
          </Button>
          <Button
            v-if="canExport"
            type="button"
            :disabled="exportMutation.isPending.value"
            data-testid="export-budget-realization-button"
            @click="() => exportMutation.mutate()"
          >
            <Download aria-hidden="true" />
            {{
              exportMutation.isPending.value ? 'Mengunduh...' : 'Unduh Excel'
            }}
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div class="print-report shrink-0 space-y-4">
          <Alert
            v-if="!canRead"
            class="no-print"
            data-testid="budget-detail-no-read-alert"
          >
            <AlertTitle>Akses Detail RAPBM tidak tersedia</AlertTitle>
            <AlertDescription>
              Anda belum memiliki izin melihat rincian dan realisasi RAPBM
              (finance-budgets.read).
            </AlertDescription>
          </Alert>

          <Alert
            v-else-if="isError"
            class="no-print"
            variant="destructive"
            role="alert"
          >
            <AlertTitle>Gagal memuat realisasi RAPBM</AlertTitle>
            <AlertDescription class="flex items-center justify-between gap-2">
              <span
                >Data detail atau realisasi rencana anggaran gagal
                diambil.</span
              >
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                Coba Lagi
              </Button>
            </AlertDescription>
          </Alert>

          <p
            v-else-if="isPending"
            class="no-print py-8 text-center text-sm text-muted-foreground"
          >
            Memuat detail dan realisasi anggaran RAPBM...
          </p>

          <template v-else-if="plan && realization">
            <div class="no-print space-y-4">
              <dl
                class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
              >
                <div class="flex flex-col gap-0.5">
                  <dt class="text-control text-muted-foreground">Status</dt>
                  <dd>
                    <Badge :variant="BUDGET_PLAN_STATUS_VARIANTS[plan.status]">
                      {{ BUDGET_PLAN_STATUS_LABELS[plan.status] }}
                    </Badge>
                  </dd>
                </div>
                <div class="flex flex-col gap-0.5">
                  <dt class="text-control text-muted-foreground">Versi</dt>
                  <dd>
                    <Badge variant="outline">Versi {{ plan.version }}</Badge>
                  </dd>
                </div>
                <div class="flex flex-col gap-0.5">
                  <dt class="text-control text-muted-foreground">
                    Tahun Ajaran
                  </dt>
                  <dd class="font-medium">{{ academicYearName }}</dd>
                </div>
                <div class="flex flex-col gap-0.5">
                  <dt class="text-control text-muted-foreground">Periode</dt>
                  <dd class="font-medium tabular-nums">
                    {{ formatAccountingDate(plan.startDate) }} -
                    {{ formatAccountingDate(plan.endDate) }}
                  </dd>
                </div>
              </dl>

              <div
                class="grid gap-4 md:grid-cols-3"
                data-testid="budget-summary-cards"
              >
                <Card gap="none">
                  <CardHeader standard>
                    <CardTitle size="md">Total Realisasi Pemasukan</CardTitle>
                  </CardHeader>
                  <CardContent variant="standard">
                    <p
                      class="text-2xl font-semibold tabular-nums text-foreground"
                    >
                      {{ formatRupiah(realization.totals.totalInflowRealized) }}
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Dianggarkan
                      {{ formatRupiah(realization.totals.realizedInflow) }}
                      dari target
                      {{ formatRupiah(realization.totals.plannedInflow) }} ({{
                        formatPercent(
                          realization.totals.inflowRealizationPercent,
                        )
                      }})
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Pemasukan non-pagu:
                      {{ formatRupiah(realization.totals.unbudgetedInflow) }}
                    </p>
                  </CardContent>
                </Card>

                <Card gap="none">
                  <CardHeader standard>
                    <CardTitle size="md">Total Realisasi Pengeluaran</CardTitle>
                  </CardHeader>
                  <CardContent variant="standard">
                    <p
                      class="text-2xl font-semibold tabular-nums text-foreground"
                    >
                      {{
                        formatRupiah(realization.totals.totalOutflowRealized)
                      }}
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Dianggarkan
                      {{ formatRupiah(realization.totals.realizedOutflow) }}
                      dari pagu
                      {{ formatRupiah(realization.totals.plannedOutflow) }} ({{
                        formatPercent(
                          realization.totals.outflowAbsorptionPercent,
                        )
                      }})
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Pengeluaran non-pagu:
                      {{ formatRupiah(realization.totals.unbudgetedOutflow) }}
                    </p>
                  </CardContent>
                </Card>

                <Card gap="none">
                  <CardHeader standard>
                    <CardTitle size="md"
                      >Pos Melebihi Pagu &amp; Non-Pagu</CardTitle
                    >
                  </CardHeader>
                  <CardContent variant="standard">
                    <p
                      class="text-2xl font-semibold tabular-nums"
                      :class="
                        realization.totals.overBudgetCategoriesCount > 0
                          ? 'text-destructive'
                          : 'text-foreground'
                      "
                    >
                      {{
                        realization.totals.overBudgetCategoriesCount
                      }}
                      kategori
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Pengeluaran non-pagu:
                      {{ formatRupiah(realization.totals.unbudgetedOutflow) }}
                    </p>
                    <p class="mt-1 text-control text-muted-foreground">
                      Pemasukan non-pagu:
                      {{ formatRupiah(realization.totals.unbudgetedInflow) }}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card
                gap="none"
                data-testid="budget-inflow-section"
              >
                <CardHeader standard>
                  <CardTitle size="md"
                    >Target &amp; Realisasi Pemasukan</CardTitle
                  >
                </CardHeader>
                <CardContent
                  variant="standard"
                  class="space-y-3"
                >
                  <p class="text-xs text-muted-foreground">
                    Realisasi pemasukan dihitung berbasis kas masuk yang telah
                    diposting ke jurnal per pos dan kategori.
                  </p>
                  <p
                    v-if="inflowLines.length === 0"
                    class="py-4 text-sm text-muted-foreground"
                  >
                    Tidak ada baris anggaran pemasukan pada rencana ini.
                  </p>
                  <div
                    v-else
                    class="overflow-x-auto"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pos Dana</TableHead>
                          <TableHead>Kategori</TableHead>
                          <TableHead class="text-right">Target Pagu</TableHead>
                          <TableHead class="text-right"
                            >Realisasi Kas</TableHead
                          >
                          <TableHead class="text-right">Selisih</TableHead>
                          <TableHead class="text-right">Capaian</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow
                          v-for="line in inflowLines"
                          :key="`${line.fundId}-${line.categoryId}`"
                        >
                          <TableCell>
                            {{ line.fundCode }} - {{ line.fundName }}
                          </TableCell>
                          <TableCell>
                            {{ line.categoryCode }} - {{ line.categoryName }}
                          </TableCell>
                          <TableCell class="text-right tabular-nums">
                            {{ formatRupiah(line.plannedAmount) }}
                          </TableCell>
                          <TableCell
                            class="text-right font-medium tabular-nums"
                          >
                            {{ formatRupiah(line.realizedAmount) }}
                          </TableCell>
                          <TableCell class="text-right tabular-nums">
                            {{ formatRupiah(line.remainingAmount) }}
                          </TableCell>
                          <TableCell class="text-right tabular-nums">
                            {{ formatPercent(line.absorptionPercent) }}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              <Card
                gap="none"
                data-testid="budget-outflow-section"
              >
                <CardHeader standard>
                  <CardTitle size="md"
                    >Pagu &amp; Realisasi Pengeluaran</CardTitle
                  >
                </CardHeader>
                <CardContent
                  variant="standard"
                  class="space-y-3"
                >
                  <p class="text-xs text-muted-foreground">
                    Kategori yang melampaui pagu ditandai Melebihi Pagu dan
                    memicu konfirmasi khusus saat persetujuan pengeluaran kas.
                  </p>
                  <p
                    v-if="outflowLines.length === 0"
                    class="py-4 text-sm text-muted-foreground"
                  >
                    Tidak ada baris anggaran pengeluaran pada rencana ini.
                  </p>
                  <div
                    v-else
                    class="overflow-x-auto"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pos Dana</TableHead>
                          <TableHead>Kategori</TableHead>
                          <TableHead class="text-right">Pagu</TableHead>
                          <TableHead class="text-right">Realisasi</TableHead>
                          <TableHead class="text-right">Sisa Pagu</TableHead>
                          <TableHead class="text-right">Serapan</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow
                          v-for="line in outflowLines"
                          :key="`${line.fundId}-${line.categoryId}`"
                        >
                          <TableCell>
                            {{ line.fundCode }} - {{ line.fundName }}
                          </TableCell>
                          <TableCell>
                            {{ line.categoryCode }} - {{ line.categoryName }}
                          </TableCell>
                          <TableCell class="text-right tabular-nums">
                            {{ formatRupiah(line.plannedAmount) }}
                          </TableCell>
                          <TableCell
                            class="text-right font-medium tabular-nums"
                          >
                            {{ formatRupiah(line.realizedAmount) }}
                          </TableCell>
                          <TableCell
                            class="text-right tabular-nums"
                            :class="
                              line.remainingAmount < 0
                                ? 'text-destructive'
                                : 'text-foreground'
                            "
                          >
                            {{ formatRupiah(line.remainingAmount) }}
                          </TableCell>
                          <TableCell class="text-right tabular-nums">
                            {{ formatPercent(line.absorptionPercent) }}
                          </TableCell>
                          <TableCell>
                            <Badge
                              v-if="line.isOverBudget"
                              variant="destructive"
                            >
                              Melebihi Pagu
                            </Badge>
                            <Badge
                              v-else
                              variant="secondary"
                            >
                              Sesuai Pagu
                            </Badge>
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              <Card
                gap="none"
                data-testid="budget-unbudgeted-section"
              >
                <CardHeader standard>
                  <CardTitle size="md">Realisasi di Luar Pagu RAPBM</CardTitle>
                </CardHeader>
                <CardContent
                  variant="standard"
                  class="space-y-3"
                >
                  <p class="text-xs text-muted-foreground">
                    Transaksi aktual yang diposting pada pos dan kategori yang
                    belum dianggarkan dalam rencana ini.
                  </p>
                  <p
                    v-if="unbudgetedLines.length === 0"
                    class="py-4 text-sm text-muted-foreground"
                  >
                    Tidak ada realisasi di luar pagu RAPBM selama periode ini.
                  </p>
                  <div
                    v-else
                    class="overflow-x-auto"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Arah</TableHead>
                          <TableHead>Pos Dana</TableHead>
                          <TableHead>Kategori</TableHead>
                          <TableHead class="text-right"
                            >Realisasi Aktual</TableHead
                          >
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow
                          v-for="line in unbudgetedLines"
                          :key="`${line.direction}-${line.fundId}-${line.categoryId}`"
                        >
                          <TableCell>
                            <Badge variant="outline">
                              {{ CATEGORY_DIRECTION_LABELS[line.direction] }}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {{ line.fundCode }} - {{ line.fundName }}
                          </TableCell>
                          <TableCell>
                            {{ line.categoryCode }} - {{ line.categoryName }}
                          </TableCell>
                          <TableCell
                            class="text-right font-medium tabular-nums"
                          >
                            {{ formatRupiah(line.realizedAmount) }}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div
              v-if="realization && !isError"
              class="print-only space-y-4"
              data-testid="budget-print-sheet"
            >
              <ReportPrintHeader
                title="Laporan Realisasi Anggaran RAPBM"
                :subtitle="`${plan.name} (${formatAccountingDate(plan.startDate)} - ${formatAccountingDate(plan.endDate)})`"
                :fund-label="`Tahun Ajaran ${academicYearName}`"
              />

              <div class="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead class="px-2">Arah</TableHead>
                      <TableHead class="px-2">Pos Dana</TableHead>
                      <TableHead class="px-2">Kategori</TableHead>
                      <TableHead class="px-2 text-right">Pagu</TableHead>
                      <TableHead class="px-2 text-right">Realisasi</TableHead>
                      <TableHead class="px-2 text-right">Sisa</TableHead>
                      <TableHead class="px-2 text-right">Serapan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow
                      v-for="line in realization.lines"
                      :key="`print-${line.fundId}-${line.categoryId}`"
                    >
                      <TableCell class="px-2 py-1.5">
                        {{ CATEGORY_DIRECTION_LABELS[line.direction] }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5">
                        {{ line.fundCode }} - {{ line.fundName }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5">
                        {{ line.categoryCode }} - {{ line.categoryName }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(line.plannedAmount) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(line.realizedAmount) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(line.remainingAmount) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatPercent(line.absorptionPercent) }}
                      </TableCell>
                    </TableRow>
                    <TableRow
                      v-for="line in unbudgetedLines"
                      :key="`print-unb-${line.fundId}-${line.categoryId}`"
                    >
                      <TableCell class="px-2 py-1.5">
                        {{
                          CATEGORY_DIRECTION_LABELS[line.direction]
                        }}
                        (Non-Pagu)
                      </TableCell>
                      <TableCell class="px-2 py-1.5">
                        {{ line.fundCode }} - {{ line.fundName }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5">
                        {{ line.categoryCode }} - {{ line.categoryName }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(0) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(line.realizedAmount) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(line.remainingAmount) }}
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        -
                      </TableCell>
                    </TableRow>
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-semibold"
                      >
                        Total Pemasukan Dianggarkan
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.plannedInflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.realizedInflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(
                            realization.totals.plannedInflow -
                              realization.totals.realizedInflow,
                          )
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatPercent(
                            realization.totals.inflowRealizationPercent,
                          )
                        }}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-medium"
                      >
                        Pemasukan Non-Pagu
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(realization.totals.unbudgetedInflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-semibold"
                      >
                        Total Realisasi Pemasukan
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.plannedInflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(realization.totals.totalInflowRealized)
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(
                            realization.totals.plannedInflow -
                              realization.totals.totalInflowRealized,
                          )
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatPercent(
                            computeTotalPercent(
                              realization.totals.totalInflowRealized,
                              realization.totals.plannedInflow,
                            ),
                          )
                        }}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-semibold"
                      >
                        Total Pengeluaran Dianggarkan
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.plannedOutflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.realizedOutflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(
                            realization.totals.plannedOutflow -
                              realization.totals.realizedOutflow,
                          )
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatPercent(
                            realization.totals.outflowAbsorptionPercent,
                          )
                        }}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-medium"
                      >
                        Pengeluaran Non-Pagu
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                      <TableCell class="px-2 py-1.5 text-right tabular-nums">
                        {{ formatRupiah(realization.totals.unbudgetedOutflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right text-muted-foreground tabular-nums"
                      >
                        -
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        colspan="3"
                        class="px-2 py-1.5 font-semibold"
                      >
                        Total Realisasi Pengeluaran
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{ formatRupiah(realization.totals.plannedOutflow) }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(realization.totals.totalOutflowRealized)
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatRupiah(
                            realization.totals.plannedOutflow -
                              realization.totals.totalOutflowRealized,
                          )
                        }}
                      </TableCell>
                      <TableCell
                        class="px-2 py-1.5 text-right font-semibold tabular-nums"
                      >
                        {{
                          formatPercent(
                            computeTotalPercent(
                              realization.totals.totalOutflowRealized,
                              realization.totals.plannedOutflow,
                            ),
                          )
                        }}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </div>
          </template>
        </div>
      </CardContent>
      <CardFooter
        plain
        class="no-print"
      />
    </Card>

    <BudgetPlanFormDialog
      v-model:open="editOpen"
      :editing="plan ?? null"
      :academic-years="academicYears"
      :funds="funds"
      :categories="categories"
      :submitting="updateMutation.isPending.value"
      :error-message="editError"
      @update="handleUpdate"
    />

    <BudgetApproveDialog
      :open="approveOpen"
      :plan-name="plan?.name"
      :submitting="approveMutation.isPending.value"
      @update:open="(val) => (approveOpen = val)"
      @confirm="handleConfirmApprove"
    />
  </div>
</template>
