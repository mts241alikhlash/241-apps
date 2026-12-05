<script setup lang="ts">
import { useId } from 'vue'
import { AlertTriangle, CheckCircle2, RefreshCw, Scale } from '@lucide/vue'
import { DateRangePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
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
import { ACCOUNT_TYPE_LABELS } from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  DateRangeValue,
  FundItem,
  TrialBalanceReport,
} from '../../shared/types'
import type { SemesterPresetOption } from '../composables/useSemesterPresets'
import SemesterPresetField from './SemesterPresetField.vue'

defineProps<{
  funds: FundItem[]
  semesterPresets?: SemesterPresetOption[]
  report: TrialBalanceReport | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
}>()

const fundId = defineModel<string>('fundId', { required: true })
const dateRange = defineModel<DateRangeValue>('dateRange', { required: true })

const fundSelectId = useId()
const dateId = useId()
</script>

<template>
  <div class="space-y-4">
    <div class="no-print flex flex-wrap items-end gap-3">
      <FloatingLabelField
        label="Pos Dana"
        :for="fundSelectId"
        class="w-full sm:w-48"
        floating
      >
        <Select v-model="fundId">
          <SelectTrigger
            :id="fundSelectId"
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
      <AlertTitle>Gagal memuat Neraca Saldo</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>Terjadi gangguan saat mengambil data neraca saldo.</span>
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
      v-else-if="!report || report.rows.length === 0"
      class="border"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Scale aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Belum ada saldo akun</EmptyTitle>
        <EmptyDescription>
          Tidak ada saldo atau mutasi akun pada periode yang dipilih.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <Card
      v-else
      gap="none"
    >
      <CardHeader standard>
        <CardTitle size="md">
          Neraca Saldo per {{ formatAccountingDate(report.asOfDate) }}
        </CardTitle>
        <Badge
          :variant="report.isBalanced ? 'success' : 'destructive'"
          data-testid="trial-balance-status-badge"
        >
          <CheckCircle2
            v-if="report.isBalanced"
            aria-hidden="true"
          />
          <AlertTriangle
            v-else
            aria-hidden="true"
          />
          {{
            report.isBalanced
              ? 'Total Debit = Total Kredit (Seimbang)'
              : 'Tidak Seimbang'
          }}
        </Badge>
      </CardHeader>
      <CardContent variant="flush">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow class="bg-table-header hover:bg-table-header">
                <TableHead class="px-4">Kode</TableHead>
                <TableHead class="px-4">Nama Akun</TableHead>
                <TableHead class="px-4">Tipe</TableHead>
                <TableHead class="px-4 text-right">Awal Debit</TableHead>
                <TableHead class="px-4 text-right">Awal Kredit</TableHead>
                <TableHead class="px-4 text-right">Mutasi Debit</TableHead>
                <TableHead class="px-4 text-right">Mutasi Kredit</TableHead>
                <TableHead class="px-4 text-right">Akhir Debit</TableHead>
                <TableHead class="px-4 text-right">Akhir Kredit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="(row, index) in report.rows"
                :key="row.accountId"
                :class="
                  index % 2 === 0
                    ? 'bg-card hover:bg-table-stripe-hover'
                    : 'bg-table-stripe hover:bg-table-stripe-hover'
                "
              >
                <TableCell class="px-4 py-2 tabular-nums whitespace-nowrap">
                  {{ row.accountCode }}
                </TableCell>
                <TableCell class="px-4 py-2">
                  {{ row.accountName }}
                </TableCell>
                <TableCell class="px-4 py-2 whitespace-nowrap">
                  {{ ACCOUNT_TYPE_LABELS[row.accountType] }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.openingDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.openingCredit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.periodDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.periodCredit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-medium tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.endingDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-medium tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(row.endingCredit) }}
                </TableCell>
              </TableRow>
            </TableBody>
            <TableFooter data-testid="trial-balance-footer">
              <TableRow>
                <TableCell
                  colspan="3"
                  class="px-4 py-2 font-semibold"
                >
                  Total Keseluruhan ({{
                    report.totalDebit === report.totalCredit
                      ? 'Seimbang'
                      : 'Selisih'
                  }})
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalOpeningDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalOpeningCredit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalPeriodDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalPeriodCredit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalDebit) }}
                </TableCell>
                <TableCell
                  class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                >
                  {{ formatRupiah(report.totalCredit) }}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
