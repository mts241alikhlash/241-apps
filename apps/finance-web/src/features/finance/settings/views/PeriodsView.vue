<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import { MONTH_NAMES } from '../../shared/config'
import {
  extractFinanceError,
  formatMonthLabel,
  formatRupiah,
} from '../../shared/format'
import type { PostOpeningBalancePayload } from '../../shared/types'
import OpeningBalanceForm from '../components/OpeningBalanceForm.vue'
import {
  createPeriodColumns,
  type PeriodMonthRow,
} from '../components/periodColumns'
import ReopenPeriodDialog from '../components/ReopenPeriodDialog.vue'
import { usePeriodsSettings } from '../composables/usePeriodsSettings'

const currentYear = new Date().getFullYear()
const YEAR_OPTIONS = Array.from(
  { length: 4 },
  (_, index) => currentYear - 2 + index,
)

const {
  selectedYear,
  canReadPeriods,
  canClosePeriod,
  canReopenPeriod,
  canManageOpeningBalance,
  periods,
  periodsPending,
  periodsError,
  refetchPeriods,
  accounts,
  cashAccounts,
  funds,
  closePeriodMutation,
  reopenPeriodMutation,
  postOpeningBalanceMutation,
} = usePeriodsSettings()

const activeTab = ref(canReadPeriods.value ? 'periods' : 'opening-balance')

const yearSelectValue = computed({
  get: () => String(selectedYear.value),
  set: (value: string) => {
    selectedYear.value = Number(value)
  },
})

const desktopYearFieldId = useId()
const mobileYearFieldId = useId()

const monthRows = computed<PeriodMonthRow[]>(() => {
  const byMonth = new Map(periods.value.map((item) => [item.month, item]))
  return MONTH_NAMES.map((monthLabel, index) => {
    const month = index + 1
    const existing = byMonth.get(month)
    return {
      year: selectedYear.value,
      month,
      monthLabel,
      status: existing?.status ?? 'OPEN',
      closedAt: existing?.closedAt ?? null,
      reopenReason: existing?.reopenReason ?? null,
    }
  })
})

const closeTarget = ref<PeriodMonthRow | null>(null)
const reopenTarget = ref<{ year: number; month: number } | null>(null)
const reopenError = ref<string | null>(null)
const openingError = ref<string | null>(null)
const pendingOpeningPayload = ref<PostOpeningBalancePayload | null>(null)
const openingFormRef = ref<InstanceType<typeof OpeningBalanceForm> | null>(null)

const pendingOpeningTotal = computed(
  () =>
    pendingOpeningPayload.value?.lines.reduce(
      (sum, line) => sum + (Number(line.debit) || 0),
      0,
    ) ?? 0,
)

async function confirmClose() {
  if (!closeTarget.value) return
  try {
    await closePeriodMutation.mutateAsync({
      year: closeTarget.value.year,
      month: closeTarget.value.month,
    })
    closeTarget.value = null
  } catch {
    closeTarget.value = null
  }
}

async function handleReopen(payload: {
  year: number
  month: number
  reopenReason: string
}) {
  reopenError.value = null
  try {
    await reopenPeriodMutation.mutateAsync(payload)
    reopenTarget.value = null
  } catch (error: unknown) {
    reopenError.value = extractFinanceError(
      error,
      'Gagal membuka kembali periode.',
    )
  }
}

function handleOpeningBalance(payload: PostOpeningBalancePayload) {
  openingError.value = null
  pendingOpeningPayload.value = payload
}

async function confirmOpeningBalance() {
  if (!pendingOpeningPayload.value) return
  openingError.value = null
  try {
    await postOpeningBalanceMutation.mutateAsync(pendingOpeningPayload.value)
    openingFormRef.value?.resetEntry()
    pendingOpeningPayload.value = null
  } catch (error: unknown) {
    pendingOpeningPayload.value = null
    openingError.value = extractFinanceError(
      error,
      'Gagal memposting saldo awal.',
    )
  }
}

const columns = computed(() =>
  createPeriodColumns({
    canClose: canClosePeriod.value,
    canReopen: canReopenPeriod.value,
    onClose: (row) => {
      closeTarget.value = row
    },
    onReopen: (row) => {
      reopenError.value = null
      reopenTarget.value = { year: row.year, month: row.month }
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
        <CardTitle size="lg">Periode &amp; Saldo Awal</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <Tabs
          v-model="activeTab"
          class="shrink-0"
        >
          <Card
            gap="none"
            class="overflow-hidden"
          >
            <CardHeader
              class="flex flex-row items-stretch justify-between gap-3 border-b bg-muted/30 px-4 py-0 [.border-b]:pb-0"
            >
              <TabsList class="-mb-px items-stretch border-b-0">
                <TabsTrigger
                  v-if="canReadPeriods"
                  value="periods"
                >
                  Periode Fiskal
                </TabsTrigger>
                <TabsTrigger
                  v-if="canManageOpeningBalance"
                  value="opening-balance"
                >
                  Saldo Awal
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent
                v-if="canReadPeriods"
                value="periods"
                class="space-y-4"
              >
                <Alert
                  v-if="periodsError"
                  variant="destructive"
                  role="alert"
                >
                  <AlertTitle>Gagal memuat periode fiskal</AlertTitle>
                  <AlertDescription
                    class="flex items-center justify-between gap-2"
                  >
                    <span>Status penutupan periode gagal diambil.</span>
                    <Button
                      type="button"
                      variant="outline"
                      @click="() => void refetchPeriods()"
                    >
                      Muat Ulang
                    </Button>
                  </AlertDescription>
                </Alert>

                <DataTable
                  v-else
                  mobile="cards"
                  :columns="columns"
                  :data="monthRows"
                  :is-loading="periodsPending"
                  :page-size="12"
                  hide-pagination
                  hide-per-page
                  item-label="periode fiskal"
                >
                  <template #filters>
                    <FloatingLabelField
                      label="Tahun"
                      :for="desktopYearFieldId"
                      class="w-fit min-w-28"
                      floating
                    >
                      <Select v-model="yearSelectValue">
                        <SelectTrigger
                          :id="desktopYearFieldId"
                          class="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            v-for="yearOption in YEAR_OPTIONS"
                            :key="yearOption"
                            :value="String(yearOption)"
                          >
                            {{ yearOption }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FloatingLabelField>
                  </template>

                  <template #mobile-filter>
                    <FloatingLabelField
                      label="Tahun"
                      :for="mobileYearFieldId"
                      class="w-fit min-w-28"
                      data-testid="periods-mobile-year-filter"
                      floating
                    >
                      <Select v-model="yearSelectValue">
                        <SelectTrigger
                          :id="mobileYearFieldId"
                          class="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            v-for="yearOption in YEAR_OPTIONS"
                            :key="yearOption"
                            :value="String(yearOption)"
                          >
                            {{ yearOption }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FloatingLabelField>
                  </template>

                  <template #empty>
                    <DataTableEmpty message="Belum ada data periode fiskal." />
                  </template>
                </DataTable>
              </TabsContent>

              <TabsContent
                v-if="canManageOpeningBalance"
                value="opening-balance"
              >
                <OpeningBalanceForm
                  ref="openingFormRef"
                  :accounts="accounts"
                  :cash-accounts="cashAccounts"
                  :funds="funds"
                  :submitting="postOpeningBalanceMutation.isPending.value"
                  :error-message="openingError"
                  @submit="handleOpeningBalance"
                />
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

    <AlertDialog
      :open="closeTarget !== null"
      @update:open="(val) => val || (closeTarget = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Tutup Periode
            {{
              closeTarget
                ? formatMonthLabel(closeTarget.year, closeTarget.month)
                : ''
            }}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Transaksi kas, transfer, dan jurnal pada periode yang sudah ditutup
            tidak dapat ditambahkan atau diubah kecuali periode dibuka kembali.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="closePeriodMutation.isPending.value"
            @click="closeTarget = null"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            :disabled="closePeriodMutation.isPending.value"
            data-testid="confirm-close-period"
            @click="confirmClose"
          >
            {{
              closePeriodMutation.isPending.value
                ? 'Menutup...'
                : 'Tutup Periode'
            }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog
      :open="pendingOpeningPayload !== null"
      @update:open="(val) => val || (pendingOpeningPayload = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Posting Saldo Awal?</AlertDialogTitle>
          <AlertDialogDescription>
            Jurnal saldo awal tanggal
            {{ pendingOpeningPayload?.entryDate ?? '-' }} sebesar
            {{ formatRupiah(pendingOpeningTotal) }} akan diposting ke buku besar
            dan tidak dapat diubah atau dihapus langsung.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="postOpeningBalanceMutation.isPending.value"
            @click="pendingOpeningPayload = null"
          >
            Batal
          </Button>
          <Button
            type="button"
            :disabled="postOpeningBalanceMutation.isPending.value"
            data-testid="confirm-post-opening-balance"
            @click="confirmOpeningBalance"
          >
            {{
              postOpeningBalanceMutation.isPending.value
                ? 'Memposting...'
                : 'Posting'
            }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <ReopenPeriodDialog
      :open="reopenTarget !== null"
      :period="reopenTarget"
      :submitting="reopenPeriodMutation.isPending.value"
      :error-message="reopenError"
      @update:open="(val) => val || (reopenTarget = null)"
      @submit="handleReopen"
    />
  </div>
</template>
