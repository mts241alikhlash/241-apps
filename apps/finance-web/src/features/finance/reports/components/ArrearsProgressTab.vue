<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Download, RefreshCw } from '@lucide/vue'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { billsService } from '../../bills/services/billsService'
import { feeConfigsService } from '../../fee-configs/services/feeConfigsService'
import { downloadCsvExcel } from '../../shared/exportCsv'
import { formatRupiah } from '../../shared/format'
import { referencesService } from '../../shared/services/referencesService'
import {
  buildFeeTypeBillingProgress,
  buildGradeBillingProgress,
} from '../utils/billingRecap'

const props = defineProps<{
  active: boolean
  fundId: string
  academicYearId: string
}>()

const { hasPermission } = useAuthSession()
const canReadBills = computed(() => hasPermission('finance-bills.read'))
const canReadFeeConfigs = computed(
  () =>
    hasPermission('finance-fee-configs.read') ||
    hasPermission('finance-fee-configs.manage'),
)

const queryParams = computed(() => ({
  limit: 500,
  ...(props.fundId !== 'ALL' && { fundId: props.fundId }),
  ...(props.academicYearId !== 'ALL' && {
    academicYearId: props.academicYearId,
  }),
}))

const billsQuery = useQuery({
  queryKey: ['finance', 'reports', 'billing-recap-bills', queryParams],
  queryFn: () => billsService.list(queryParams.value),
  enabled: computed(() => props.active && canReadBills.value),
})

const studentsQuery = useQuery({
  queryKey: ['finance', 'references', 'students', 'all'],
  queryFn: () => referencesService.searchStudents({ limit: 1000 }),
  enabled: computed(() => props.active && canReadBills.value),
})

const feeTypesQuery = useQuery({
  queryKey: ['finance', 'fee-configs', 'types'],
  queryFn: () => feeConfigsService.listFeeTypes(),
  enabled: computed(() => props.active && canReadFeeConfigs.value),
})

const studentGradeByUserId = computed(() => {
  const map = new Map<string, string>()
  for (const stu of studentsQuery.data.value ?? []) {
    if (stu.gradeName) map.set(stu.userId, stu.gradeName)
  }
  return map
})

const feeTypesById = computed(
  () =>
    new Map(
      (feeTypesQuery.data.value ?? []).map((ft) => [
        ft.id,
        { code: ft.code, name: ft.name },
      ]),
    ),
)

const bills = computed(() => billsQuery.data.value?.data ?? [])

const gradeProgress = computed(() =>
  buildGradeBillingProgress(bills.value, studentGradeByUserId.value),
)

const feeTypeProgress = computed(() =>
  buildFeeTypeBillingProgress(bills.value, feeTypesById.value),
)

function exportGradeRecap() {
  downloadCsvExcel(
    'rekap-progres-per-kelas.csv',
    [
      'Tingkat / Kelas',
      'Jumlah Santri',
      'Jumlah Tagihan',
      'Total Tagihan',
      'Terbayar',
      'Sisa',
      'Progres (%)',
    ],
    gradeProgress.value.rows.map((row) => [
      row.groupName,
      row.payerCount,
      row.billCount,
      row.billed,
      row.paid,
      row.remaining,
      row.progressPercent,
    ]),
  )
}

function exportFeeTypeRecap() {
  downloadCsvExcel(
    'rekap-progres-per-jenis-biaya.csv',
    [
      'Jenis Biaya',
      'Jumlah Item',
      'Total Tagihan',
      'Terbayar',
      'Sisa',
      'Progres (%)',
    ],
    feeTypeProgress.value.rows.map((row) => [
      row.label,
      row.itemCount,
      row.billed,
      row.paid,
      row.remaining,
      row.progressPercent,
    ]),
  )
}
</script>

<template>
  <div
    class="space-y-4"
    data-testid="arrears-progress-tab"
  >
    <Alert
      v-if="!canReadBills"
      role="alert"
    >
      <AlertTitle>Izin tagihan diperlukan</AlertTitle>
      <AlertDescription>
        Rekap progres memerlukan izin finance-bills.read untuk menghitung total
        tagihan dan realisasi pembayaran.
      </AlertDescription>
    </Alert>

    <div
      v-else-if="billsQuery.isPending.value"
      class="space-y-3"
    >
      <Skeleton class="h-32 w-full" />
      <Skeleton class="h-32 w-full" />
    </div>

    <Alert
      v-else-if="billsQuery.isError.value"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat rekap progres tagihan</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil data tagihan.</span>
        <Button
          type="button"
          variant="outline"
          @click="() => void billsQuery.refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <Empty
      v-else-if="bills.length === 0"
      class="border"
    >
      <EmptyHeader>
        <EmptyTitle>Belum ada data tagihan</EmptyTitle>
        <EmptyDescription>
          Tidak ada tagihan yang cocok dengan filter pos dana dan tahun ajaran
          saat ini.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <template v-else>
      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Progres Tagihan per Tingkat / Kelas</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="no-print shrink-0"
            data-testid="export-grade-progress-button"
            @click="exportGradeRecap"
          >
            <Download aria-hidden="true" />
            Unduh Excel
          </Button>
        </CardHeader>
        <CardContent class="p-0">
          <div class="overflow-x-auto">
            <Table data-testid="grade-progress-table">
              <TableHeader>
                <TableRow class="bg-table-header hover:bg-table-header">
                  <TableHead class="px-3">Tingkat / Kelas</TableHead>
                  <TableHead class="px-3 text-right">Pembayar</TableHead>
                  <TableHead class="px-3 text-right">Tagihan</TableHead>
                  <TableHead class="px-3 text-right">Tanggungan</TableHead>
                  <TableHead class="px-3 text-right">Terbayar</TableHead>
                  <TableHead class="px-3 text-right">Kurang</TableHead>
                  <TableHead class="px-3 text-right">Progres</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(row, index) in gradeProgress.rows"
                  :key="row.groupName"
                  :class="
                    index % 2 === 0
                      ? 'bg-card hover:bg-table-stripe-hover'
                      : 'bg-table-stripe hover:bg-table-stripe-hover'
                  "
                >
                  <TableCell class="px-3 py-2 font-medium">
                    {{ row.groupName }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ row.payerCount }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ row.billCount }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(row.billed) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right text-success tabular-nums"
                  >
                    {{ formatRupiah(row.paid) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(row.remaining) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    <div class="inline-flex items-center gap-2">
                      <div
                        class="h-2 w-20 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          class="h-full rounded-full bg-primary"
                          :style="{
                            width: `${Math.min(100, row.progressPercent)}%`,
                          }"
                        />
                      </div>
                      <span class="w-12 font-medium">
                        {{ row.progressPercent }}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell class="px-3 py-2 font-semibold">Total</TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ gradeProgress.totals.payerCount }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ gradeProgress.totals.billCount }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(gradeProgress.totals.billed) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold text-success tabular-nums"
                  >
                    {{ formatRupiah(gradeProgress.totals.paid) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(gradeProgress.totals.remaining) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ gradeProgress.totals.progressPercent }}%
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Progres Tagihan per Jenis Biaya</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="no-print shrink-0"
            data-testid="export-feetype-progress-button"
            @click="exportFeeTypeRecap"
          >
            <Download aria-hidden="true" />
            Unduh Excel
          </Button>
        </CardHeader>
        <CardContent class="p-0">
          <div class="overflow-x-auto">
            <Table data-testid="feetype-progress-table">
              <TableHeader>
                <TableRow class="bg-table-header hover:bg-table-header">
                  <TableHead class="px-3">Jenis Biaya</TableHead>
                  <TableHead class="px-3 text-right">Item</TableHead>
                  <TableHead class="px-3 text-right">Tanggungan</TableHead>
                  <TableHead class="px-3 text-right">Terbayar</TableHead>
                  <TableHead class="px-3 text-right">Kurang</TableHead>
                  <TableHead class="px-3 text-right">Progres</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(row, index) in feeTypeProgress.rows"
                  :key="row.feeTypeId"
                  :class="
                    index % 2 === 0
                      ? 'bg-card hover:bg-table-stripe-hover'
                      : 'bg-table-stripe hover:bg-table-stripe-hover'
                  "
                >
                  <TableCell class="px-3 py-2 font-medium">
                    {{ row.label }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ row.itemCount }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(row.billed) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right text-success tabular-nums"
                  >
                    {{ formatRupiah(row.paid) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(row.remaining) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    <div class="inline-flex items-center gap-2">
                      <div
                        class="h-2 w-20 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          class="h-full rounded-full bg-primary"
                          :style="{
                            width: `${Math.min(100, row.progressPercent)}%`,
                          }"
                        />
                      </div>
                      <span class="w-12 font-medium">
                        {{ row.progressPercent }}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell class="px-3 py-2 font-semibold">Total</TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ feeTypeProgress.totals.itemCount }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(feeTypeProgress.totals.billed) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold text-success tabular-nums"
                  >
                    {{ formatRupiah(feeTypeProgress.totals.paid) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(feeTypeProgress.totals.remaining) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ feeTypeProgress.totals.progressPercent }}%
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
