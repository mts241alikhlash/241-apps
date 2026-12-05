<script setup lang="ts">
import { useId } from 'vue'
import { FileText, RefreshCw } from '@lucide/vue'
import { DateRangePicker } from '@mts241alikhlash/ui'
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
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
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
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type { ActivityReport, DateRangeValue } from '../../shared/types'
import type { SemesterPresetOption } from '../composables/useSemesterPresets'
import Isak35SectionRows from './Isak35SectionRows.vue'
import SemesterPresetField from './SemesterPresetField.vue'

defineProps<{
  semesterPresets?: SemesterPresetOption[]
  report: ActivityReport | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
}>()

const dateRange = defineModel<DateRangeValue>('dateRange', { required: true })
const dateId = useId()
</script>

<template>
  <div class="space-y-4">
    <div class="no-print flex flex-wrap items-end gap-3">
      <FloatingLabelField
        label="Rentang Tanggal"
        :for="dateId"
        class="w-full sm:w-56"
        floating
      >
        <DateRangePicker
          :id="dateId"
          v-model="dateRange"
        />
      </FloatingLabelField>

      <SemesterPresetField
        v-if="semesterPresets?.length"
        v-model:date-range="dateRange"
        :presets="semesterPresets"
        inline
      />
    </div>

    <div
      v-if="isPending"
      class="space-y-3"
    >
      <Skeleton class="h-10 w-full" />
      <Skeleton class="h-48 w-full" />
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat Laporan Aktivitas</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>Terjadi gangguan saat mengambil laporan aktivitas ISAK 35.</span>
        <Button
          type="button"
          variant="outline"
          @click="onRetry"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <Empty
      v-else-if="!report"
      class="border"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileText aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Data aktivitas belum tersedia</EmptyTitle>
        <EmptyDescription>
          Pilih rentang tanggal untuk menampilkan laporan aktivitas ISAK 35.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <Card
      v-else
      gap="none"
    >
      <CardHeader standard>
        <CardTitle size="md">
          Laporan Aktivitas (ISAK 35):
          {{ formatAccountingDate(report.fromDate) }} s.d.
          {{ formatAccountingDate(report.toDate) }}
        </CardTitle>
      </CardHeader>
      <CardContent variant="flush">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow class="bg-table-header hover:bg-table-header">
                <TableHead class="px-4">Kode</TableHead>
                <TableHead class="px-4">Uraian Akun</TableHead>
                <TableHead class="px-4 text-right">Tanpa Pembatasan</TableHead>
                <TableHead class="px-4 text-right">Dengan Pembatasan</TableHead>
                <TableHead class="px-4 text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <Isak35SectionRows
                title="Pendapatan"
                :items="report.revenues"
                total-label="Jumlah Pendapatan"
                :total="report.totalRevenue"
                empty-label="Tidak ada pendapatan pada periode ini."
              />

              <Isak35SectionRows
                v-if="report.contraRevenues.length > 0"
                title="Potongan & Keringanan"
                :items="report.contraRevenues"
                total-label="Jumlah Potongan & Keringanan"
                :total="report.totalContraRevenue"
                negate
              />

              <TableRow class="bg-muted/30 hover:bg-muted/30 font-semibold">
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Pendapatan Bersih
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netRevenue.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netRevenue.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netRevenue.total) }}
                </TableCell>
              </TableRow>

              <Isak35SectionRows
                title="Beban"
                :items="report.expenses"
                total-label="Jumlah Beban"
                :total="report.totalExpense"
                empty-label="Tidak ada beban pada periode ini."
              />

              <TableRow
                class="bg-card hover:bg-table-stripe-hover font-semibold"
              >
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Surplus / (Defisit) Periode Berjalan
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.surplusDeficit.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.surplusDeficit.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.surplusDeficit.total) }}
                </TableCell>
              </TableRow>

              <TableRow class="bg-table-stripe hover:bg-table-stripe-hover">
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Reklasifikasi Aset Neto Antar Pembatasan
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{
                    formatRupiah(report.netAssetReclassification.unrestricted)
                  }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netAssetReclassification.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netAssetReclassification.total) }}
                </TableCell>
              </TableRow>

              <TableRow class="bg-card hover:bg-table-stripe-hover">
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Perubahan Aset Neto Lainnya
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netAssetOtherChanges.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netAssetOtherChanges.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.netAssetOtherChanges.total) }}
                </TableCell>
              </TableRow>

              <TableRow
                class="bg-table-stripe hover:bg-table-stripe-hover font-medium"
              >
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Kenaikan / (Penurunan) Aset Neto
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.changeInNetAssets.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.changeInNetAssets.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.changeInNetAssets.total) }}
                </TableCell>
              </TableRow>

              <TableRow class="bg-card hover:bg-table-stripe-hover">
                <TableCell
                  colspan="2"
                  class="px-4 py-2"
                >
                  Aset Neto Awal Periode
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.beginningNetAssets.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.beginningNetAssets.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.beginningNetAssets.total) }}
                </TableCell>
              </TableRow>
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell
                  colspan="2"
                  class="px-4 py-2 font-semibold"
                >
                  Aset Neto Akhir Periode
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.endingNetAssets.unrestricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.endingNetAssets.restricted) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.endingNetAssets.total) }}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
