<script setup lang="ts">
import { computed, useId } from 'vue'
import { RefreshCw, Send } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { PAYROLL_RUN_KIND_LABELS } from '../../shared/config'
import { formatMonthLabel, formatRupiah } from '../../shared/format'
import type { PayrollRunIntegrationItem } from '../../shared/types'

const props = defineProps<{
  runs: PayrollRunIntegrationItem[]
  isPending: boolean
  isError: boolean
  canPost: boolean
}>()

const yearFilter = defineModel<string>('yearFilter', { required: true })

const emit = defineEmits<{
  refresh: []
  openPost: [run: PayrollRunIntegrationItem]
}>()

const yearSelectId = useId()

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear()
  const years = new Set<number>([currentYear, currentYear - 1, currentYear + 1])
  for (const run of props.runs) {
    years.add(run.year)
  }
  return Array.from(years)
    .sort((a, b) => b - a)
    .map(String)
})

function isPostDisabled(run: PayrollRunIntegrationItem): boolean {
  return !props.canPost || run.superseded || run.deltaNet === 0
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <FloatingLabelField
        label="Tahun Daftar Gaji"
        :for="yearSelectId"
        class="w-fit min-w-40"
        floating
      >
        <Select
          v-model="yearFilter"
          data-testid="payroll-year-filter"
        >
          <SelectTrigger :id="yearSelectId">
            <SelectValue placeholder="Semua Tahun" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Tahun</SelectItem>
            <SelectItem
              v-for="yr in yearOptions"
              :key="yr"
              :value="yr"
            >
              {{ yr }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>

      <Button
        type="button"
        variant="outline"
        :disabled="isPending"
        @click="emit('refresh')"
      >
        <RefreshCw aria-hidden="true" />
        Muat Ulang Gaji
      </Button>
    </div>

    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat antrean daftar gaji</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Data daftar gaji disetujui dari layanan SDM gagal diambil.</span>
        <Button
          type="button"
          variant="outline"
          @click="emit('refresh')"
        >
          Coba Lagi
        </Button>
      </AlertDescription>
    </Alert>

    <Card
      v-else
      gap="none"
    >
      <CardHeader standard>
        <CardTitle size="md">Antrean Posting Daftar Gaji (HR)</CardTitle>
      </CardHeader>
      <CardContent variant="standard">
        <p
          v-if="isPending"
          class="py-6 text-center text-sm text-muted-foreground"
        >
          Memuat antrean daftar gaji...
        </p>

        <p
          v-else-if="runs.length === 0"
          class="py-6 text-center text-sm text-muted-foreground"
        >
          Belum ada daftar gaji yang disetujui untuk tahun ini.
        </p>

        <div
          v-else
          class="overflow-x-auto"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Periode &amp; Jenis</TableHead>
                <TableHead class="text-right">Pegawai</TableHead>
                <TableHead class="text-right">Gaji Bersih</TableHead>
                <TableHead class="text-right">Sudah Diposting</TableHead>
                <TableHead class="text-right">Selisih (Delta)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead class="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="run in runs"
                :key="run.id"
              >
                <TableCell>
                  <div class="font-medium text-foreground">
                    {{ formatMonthLabel(run.year, run.month) }}
                  </div>
                  <div class="text-xs text-muted-foreground">
                    {{ PAYROLL_RUN_KIND_LABELS[run.kind] }} #{{ run.sequence }}
                    <span v-if="run.note"> - {{ run.note }}</span>
                  </div>
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ run.totals.employeeCount }}
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ formatRupiah(run.totals.net) }}
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ formatRupiah(run.postedNet) }}
                </TableCell>
                <TableCell
                  class="text-right font-semibold tabular-nums"
                  :class="
                    run.deltaNet < 0 ? 'text-destructive' : 'text-foreground'
                  "
                >
                  {{ formatRupiah(run.deltaNet) }}
                </TableCell>
                <TableCell>
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge
                      v-if="run.superseded"
                      variant="outline"
                      :data-testid="`payroll-superseded-badge-${run.id}`"
                    >
                      Tergantikan
                    </Badge>
                    <Badge
                      v-else-if="run.deltaNet === 0"
                      variant="secondary"
                      :data-testid="`payroll-reconciled-badge-${run.id}`"
                    >
                      Terekonsiliasi
                    </Badge>
                    <Badge
                      v-else
                      variant="default"
                    >
                      Siap Posting
                    </Badge>
                    <span
                      v-if="run.importedEntryNumber"
                      class="text-xs text-muted-foreground tabular-nums"
                    >
                      {{ run.importedEntryNumber }}
                    </span>
                  </div>
                </TableCell>
                <TableCell class="text-right">
                  <Button
                    type="button"
                    size="sm"
                    :disabled="isPostDisabled(run)"
                    :data-testid="`open-post-payroll-${run.id}`"
                    @click="emit('openPost', run)"
                  >
                    <Send aria-hidden="true" />
                    Posting Gaji
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
