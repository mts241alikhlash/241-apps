<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import { DatePicker, FormattedNumberInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  formatMonthLabel,
  formatRupiah,
  isOperationalFund,
  todayIsoDate,
} from '../../shared/format'
import type {
  AccountItem,
  CashAccountItem,
  FundItem,
  PayrollRunIntegrationItem,
  PostPayrollRunPayload,
} from '../../shared/types'
import {
  createPayrollPostSchema,
  type PayrollAllocationDraft,
} from '../schemas/payrollSchema'

interface PayrollAllocationRowState extends PayrollAllocationDraft {
  _key: string
}

const props = defineProps<{
  open: boolean
  run: PayrollRunIntegrationItem | null
  cashAccounts: CashAccountItem[]
  accounts: AccountItem[]
  funds: FundItem[]
  submitting: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: PostPayrollRunPayload]
}>()

let nextAllocSeq = 1
function nextAllocKey(): string {
  return `payroll-alloc-${nextAllocSeq++}`
}

const cashAccountId = ref('')
const transactionDate = ref(todayIsoDate())
const recoveryAccountCode = ref('5101')
const allocations = ref<PayrollAllocationRowState[]>([])
const validationError = ref<string | null>(null)

const cashSelectId = useId()
const dateInputId = useId()
const recoverySelectId = useId()

const activeCashAccounts = computed(() =>
  props.cashAccounts.filter((item) => item.isActive),
)

const operationalFunds = computed(() =>
  props.funds.filter((item) => item.isActive && isOperationalFund(item)),
)

const recoveryAccounts = computed(() =>
  props.accounts.filter(
    (item) =>
      item.isActive &&
      item.isPosting &&
      (item.type === 'EXPENSE' || item.type === 'REVENUE'),
  ),
)

const isNegativeDelta = computed(() => (props.run?.deltaNet ?? 0) < 0)
const targetAbsDelta = computed(() => Math.abs(props.run?.deltaNet ?? 0))

const allocationTotal = computed(() =>
  allocations.value.reduce((acc, row) => acc + (Number(row.amount) || 0), 0),
)

const difference = computed(() => targetAbsDelta.value - allocationTotal.value)

const parsedValidation = computed(() =>
  createPayrollPostSchema({
    targetAbsDelta: targetAbsDelta.value,
    isNegativeDelta: isNegativeDelta.value,
  }).safeParse({
    cashAccountId: cashAccountId.value,
    transactionDate: transactionDate.value,
    recoveryAccountCode: isNegativeDelta.value
      ? recoveryAccountCode.value
      : undefined,
    allocations: allocations.value,
  }),
)

const canSubmit = computed(
  () =>
    !props.submitting &&
    Boolean(props.run) &&
    targetAbsDelta.value > 0 &&
    parsedValidation.value.success,
)

function resetFromProps() {
  validationError.value = null
  const preferredCash =
    activeCashAccounts.value.find((item) => item.isDefault) ??
    activeCashAccounts.value[0]
  cashAccountId.value = preferredCash?.id ?? ''
  transactionDate.value = todayIsoDate()
  const preferredRecovery =
    recoveryAccounts.value.find((item) => item.code === '5101')?.code ??
    recoveryAccounts.value[0]?.code ??
    '5101'
  recoveryAccountCode.value = isNegativeDelta.value ? preferredRecovery : ''
  allocations.value = [
    {
      _key: nextAllocKey(),
      fundId: '',
      amount: targetAbsDelta.value,
    },
  ]
}

watch(
  [() => props.open, () => props.run?.id],
  ([isOpen]) => {
    if (isOpen && props.run) {
      resetFromProps()
    }
  },
  { immediate: true },
)

function addAllocationRow() {
  allocations.value = [
    ...allocations.value,
    { _key: nextAllocKey(), fundId: '', amount: 0 },
  ]
}

function removeAllocationRow(index: number) {
  if (allocations.value.length <= 1) return
  allocations.value = allocations.value.filter((_, idx) => idx !== index)
}

function updateRowFund(index: number, fundId: string) {
  allocations.value = allocations.value.map((row, idx) =>
    idx === index ? { ...row, fundId } : row,
  )
}

function updateRowAmount(
  index: number,
  raw: string | number | null | undefined,
) {
  const numeric = Number(raw ?? 0)
  allocations.value = allocations.value.map((row, idx) =>
    idx === index
      ? { ...row, amount: Number.isFinite(numeric) ? numeric : 0 }
      : row,
  )
}

function handleSubmit() {
  if (!props.run) return
  const check = parsedValidation.value
  if (!check.success) {
    validationError.value =
      check.error.issues[0]?.message ?? 'Periksa rincian alokasi gaji.'
    return
  }
  validationError.value = null
  const basePayload: PostPayrollRunPayload = {
    payrollRunId: props.run.id,
    cashAccountId: check.data.cashAccountId,
    transactionDate: check.data.transactionDate,
    allocations: check.data.allocations.map((line) => ({
      fundId: line.fundId,
      amount: line.amount,
    })),
  }
  if (isNegativeDelta.value) {
    emit('submit', {
      ...basePayload,
      recoveryAccountCode: check.data.recoveryAccountCode,
    })
    return
  }
  emit('submit', basePayload)
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(val) => emit('update:open', val)"
  >
    <DialogContent
      size="xl"
      data-testid="payroll-post-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{
            isNegativeDelta
              ? 'Posting Koreksi Turun Gaji'
              : 'Posting Pengeluaran Daftar Gaji'
          }}
        </DialogTitle>
        <DialogDescription v-if="run">
          Periode {{ formatMonthLabel(run.year, run.month) }} (#{{
            run.sequence
          }}) dengan selisih bersih {{ formatRupiah(run.deltaNet) }}.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="handleSubmit"
      >
        <DialogBody class="space-y-4">
          <Alert
            v-if="errorMessage || validationError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>
              {{ errorMessage ?? validationError }}
            </AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
            <FloatingLabelField
              label="Akun Kas"
              :for="cashSelectId"
              required
              floating
            >
              <Select
                v-model="cashAccountId"
                :disabled="submitting"
                data-testid="payroll-cash-account-select"
              >
                <SelectTrigger
                  :id="cashSelectId"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih akun kas..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="item in activeCashAccounts"
                    :key="item.id"
                    :value="item.id"
                  >
                    {{ item.code }} - {{ item.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>

            <FloatingLabelField
              label="Tanggal Posting"
              :for="dateInputId"
              required
              floating
            >
              <DatePicker
                :id="dateInputId"
                v-model="transactionDate"
                :disabled="submitting"
                data-testid="payroll-date-input"
              />
            </FloatingLabelField>
          </div>

          <div
            v-if="isNegativeDelta"
            class="space-y-2 rounded-md border bg-muted/30 p-3"
          >
            <FloatingLabelField
              label="Akun Pemulihan Selisih Turun"
              :for="recoverySelectId"
              required
              floating
            >
              <Select
                v-model="recoveryAccountCode"
                :disabled="submitting"
                data-testid="payroll-recovery-account-select"
              >
                <SelectTrigger
                  :id="recoverySelectId"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih akun pemulihan..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="acc in recoveryAccounts"
                    :key="acc.id"
                    :value="acc.code"
                  >
                    {{ acc.code }} - {{ acc.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
            <p class="text-xs text-muted-foreground">
              Koreksi turun gaji mendebit kas yang dikembalikan dan mengkredit
              akun beban (mis. 5101) atau pendapatan lain-lain (4109). Bila
              kelebihan bayar dicatat sebagai piutang pegawai (1209), catat
              terpisah di menu Jurnal &amp; Penyesuaian.
            </p>
          </div>

          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-medium text-foreground">
                  Alokasi per Pos Dana Operasional
                </h3>
                <p class="text-xs text-muted-foreground">
                  Pos Tabungan dikecualikan. Total alokasi wajib tepat
                  {{ formatRupiah(targetAbsDelta) }}.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                :disabled="submitting"
                data-testid="add-payroll-allocation"
                @click="addAllocationRow"
              >
                <Plus aria-hidden="true" />
                Tambah Pos
              </Button>
            </div>

            <div
              v-for="(row, idx) in allocations"
              :key="row._key"
              class="grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
            >
              <FloatingLabelField
                label="Pos Dana"
                :for="`payroll-alloc-fund-${idx}`"
                required
                floating
              >
                <Select
                  :model-value="row.fundId"
                  :disabled="submitting"
                  :data-testid="`payroll-alloc-fund-${idx}`"
                  @update:model-value="
                    (val) => updateRowFund(idx, String(val ?? ''))
                  "
                >
                  <SelectTrigger
                    :id="`payroll-alloc-fund-${idx}`"
                    class="w-full"
                  >
                    <SelectValue placeholder="Pilih pos..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="fund in operationalFunds"
                      :key="fund.id"
                      :value="fund.id"
                    >
                      {{ fund.code }} - {{ fund.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Nominal Alokasi"
                :for="`payroll-alloc-amount-${idx}`"
                required
                floating
              >
                <FormattedNumberInput
                  :id="`payroll-alloc-amount-${idx}`"
                  :model-value="row.amount"
                  prefix="Rp "
                  thousands
                  numeric
                  :disabled="submitting"
                  :data-testid="`payroll-alloc-amount-${idx}`"
                  @update:model-value="(val) => updateRowAmount(idx, val)"
                />
              </FloatingLabelField>

              <Button
                v-if="allocations.length > 1"
                type="button"
                variant="ghost"
                size="icon"
                :disabled="submitting"
                :aria-label="`Hapus baris alokasi ${idx + 1}`"
                :data-testid="`remove-payroll-allocation-${idx}`"
                @click="removeAllocationRow(idx)"
              >
                <Trash2
                  class="text-destructive"
                  aria-hidden="true"
                />
              </Button>
            </div>

            <div
              class="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm"
            >
              <span>Total Alokasi:</span>
              <div class="flex items-center gap-3 tabular-nums">
                <span
                  class="font-semibold"
                  :class="
                    difference === 0 ? 'text-foreground' : 'text-destructive'
                  "
                >
                  {{ formatRupiah(allocationTotal) }}
                </span>
                <span
                  v-if="difference !== 0"
                  class="text-xs text-destructive"
                >
                  Selisih {{ formatRupiah(difference) }}
                </span>
              </div>
            </div>
          </div>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button
            type="button"
            :disabled="!canSubmit"
            data-testid="submit-post-payroll"
            @click="handleSubmit"
          >
            {{ submitting ? 'Memposting...' : 'Posting ke Jurnal' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
