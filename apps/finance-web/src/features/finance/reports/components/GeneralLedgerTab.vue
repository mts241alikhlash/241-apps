<script setup lang="ts">
import { computed, useId } from 'vue'
import { BookOpen, RefreshCw } from '@lucide/vue'
import { AppCombobox, DateRangePicker } from '@mts241alikhlash/ui'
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
import {
  ACCOUNT_TYPE_LABELS,
  JOURNAL_SOURCE_TYPE_LABELS,
  NORMAL_BALANCE_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  AccountItem,
  DateRangeValue,
  FundItem,
  GeneralLedgerReport,
} from '../../shared/types'
import type { SemesterPresetOption } from '../composables/useSemesterPresets'
import SemesterPresetField from './SemesterPresetField.vue'

const props = defineProps<{
  accounts: AccountItem[]
  funds: FundItem[]
  semesterPresets?: SemesterPresetOption[]
  report: GeneralLedgerReport | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
}>()

const accountId = defineModel<string>('accountId', { required: true })
const fundId = defineModel<string>('fundId', { required: true })
const dateRange = defineModel<DateRangeValue>('dateRange', { required: true })

const accountSelectId = useId()
const fundSelectId = useId()
const dateId = useId()

const accountOptions = computed(() =>
  props.accounts
    .filter((acc) => acc.isPosting)
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)
</script>

<template>
  <div class="space-y-4">
    <div class="no-print flex flex-wrap items-end gap-3">
      <FloatingLabelField
        label="Akun COA"
        :for="accountSelectId"
        class="w-full sm:w-64"
        floating
      >
        <AppCombobox
          :id="accountSelectId"
          v-model="accountId"
          :options="accountOptions"
          placeholder="Semua Akun COA"
          search-placeholder="Cari kode atau nama akun..."
          empty-text="Akun COA tidak ditemukan."
        />
      </FloatingLabelField>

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
      <Skeleton class="h-40 w-full" />
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat Buku Besar</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>Terjadi gangguan saat mengambil data buku besar akun.</span>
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
      v-else-if="!report || report.accounts.length === 0"
      class="border"
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BookOpen aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Belum ada mutasi buku besar</EmptyTitle>
        <EmptyDescription>
          Tidak ada jurnal yang diposting untuk filter akun, pos, dan periode
          yang dipilih.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>

    <div
      v-else
      class="space-y-4"
    >
      <Card
        v-for="acc in report.accounts"
        :key="acc.accountId"
        gap="none"
      >
        <CardHeader standard>
          <CardTitle size="md">
            {{ acc.accountCode }} - {{ acc.accountName }}
          </CardTitle>
          <div class="flex flex-wrap items-center gap-2 text-control">
            <Badge variant="outline">
              {{ ACCOUNT_TYPE_LABELS[acc.accountType] }}
            </Badge>
            <span class="text-muted-foreground">
              Normal: {{ NORMAL_BALANCE_LABELS[acc.normalBalance] }}
            </span>
          </div>
        </CardHeader>
        <CardContent variant="flush">
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow class="bg-table-header hover:bg-table-header">
                  <TableHead class="px-4">Tanggal</TableHead>
                  <TableHead class="px-4">No. Bukti</TableHead>
                  <TableHead class="px-4">Sumber</TableHead>
                  <TableHead class="px-4">Pos</TableHead>
                  <TableHead class="px-4">Uraian</TableHead>
                  <TableHead class="px-4 text-right">Debit</TableHead>
                  <TableHead class="px-4 text-right">Kredit</TableHead>
                  <TableHead class="px-4 text-right">Saldo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow class="bg-muted/30 hover:bg-muted/30">
                  <TableCell
                    colspan="7"
                    class="px-4 py-2 font-medium"
                  >
                    Saldo Awal
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                  >
                    {{ formatRupiah(acc.openingBalance) }}
                  </TableCell>
                </TableRow>

                <TableRow v-if="acc.entries.length === 0">
                  <TableCell
                    colspan="8"
                    class="px-4 py-3 text-center text-control text-muted-foreground"
                  >
                    Tidak ada mutasi selama periode ini.
                  </TableCell>
                </TableRow>

                <TableRow
                  v-for="(entry, index) in acc.entries"
                  :key="`${entry.journalEntryId}-${index}`"
                  :class="
                    index % 2 === 0
                      ? 'bg-card hover:bg-table-stripe-hover'
                      : 'bg-table-stripe hover:bg-table-stripe-hover'
                  "
                >
                  <TableCell class="px-4 py-2 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(entry.entryDate) }}
                  </TableCell>
                  <TableCell class="px-4 py-2 tabular-nums whitespace-nowrap">
                    {{ entry.entryNumber }}
                  </TableCell>
                  <TableCell class="px-4 py-2 whitespace-nowrap">
                    {{ JOURNAL_SOURCE_TYPE_LABELS[entry.sourceType] }}
                  </TableCell>
                  <TableCell class="px-4 py-2 whitespace-nowrap">
                    {{ entry.fundName ?? '-' }}
                  </TableCell>
                  <TableCell class="px-4 py-2 whitespace-normal">
                    {{ entry.description }}
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                  >
                    {{ entry.debit > 0 ? formatRupiah(entry.debit) : '-' }}
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right tabular-nums whitespace-nowrap"
                  >
                    {{ entry.credit > 0 ? formatRupiah(entry.credit) : '-' }}
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                  >
                    {{ formatRupiah(entry.runningBalance) }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colspan="5"
                    class="px-4 py-2 font-semibold"
                  >
                    Total Mutasi &amp; Saldo Akhir
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                  >
                    {{ formatRupiah(acc.totalDebit) }}
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                  >
                    {{ formatRupiah(acc.totalCredit) }}
                  </TableCell>
                  <TableCell
                    class="px-4 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                  >
                    {{ formatRupiah(acc.endingBalance) }}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
