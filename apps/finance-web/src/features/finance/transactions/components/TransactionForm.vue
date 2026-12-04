<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import { DialogBody, DialogFooter } from '@mts241alikhlash/ui/dialog'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { fundsService } from '../../settings/services/fundsService'
import { CATEGORY_DIRECTION_LABELS } from '../../shared/config'
import {
  isOperationalFund,
  toAccountingDateInput,
  todayIsoDate,
} from '../../shared/format'
import type {
  CashAccountItem,
  CashTransactionItem,
  CreateCashTransactionPayload,
  FundItem,
  UpdateCashTransactionPayload,
} from '../../shared/types'
import {
  createTransactionFormSchema,
  validateProofFileSelection,
} from '../schemas/transactionSchema'
import TransactionProofField from './TransactionProofField.vue'

const props = defineProps<{
  editing: CashTransactionItem | null
  cashAccounts: CashAccountItem[]
  funds: FundItem[]
  canSubmit: boolean
  canApprove: boolean
  submitting?: boolean
  errorMessage?: string | null
  overBudgetRequired?: boolean
}>()

const emit = defineEmits<{
  cancel: []
  create: [
    payload: {
      data: CreateCashTransactionPayload
      proofFile: File | null
    },
  ]
  update: [
    payload: {
      id: string
      data: UpdateCashTransactionPayload
      proofFile: File | null
    },
  ]
}>()

const fundsById = computed(
  () => new Map(props.funds.map((fund) => [fund.id, fund])),
)

const operationalFundOptions = computed(() =>
  props.funds
    .filter((fund) => fund.isActive && isOperationalFund(fund))
    .map((fund) => ({
      value: fund.id,
      label: `${fund.code} - ${fund.name}`,
    })),
)

const cashAccountOptions = computed(() =>
  props.cashAccounts
    .filter((item) => item.isActive)
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

const defaultCashAccountId = computed(
  () =>
    props.cashAccounts.find((item) => item.isActive && item.isDefault)?.id ??
    props.cashAccounts.find((item) => item.isActive)?.id ??
    '',
)

const schema = createTransactionFormSchema(() => fundsById.value)

const initialDirection: CashTransactionItem['direction'] =
  props.editing?.direction ?? 'OUTFLOW'

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    direction: initialDirection,
    transactionDate: props.editing
      ? toAccountingDateInput(props.editing.transactionDate)
      : todayIsoDate(),
    cashAccountId: props.editing?.cashAccountId ?? defaultCashAccountId.value,
    fundId: props.editing?.fundId ?? '',
    categoryId: props.editing?.categoryId ?? '',
    amount: props.editing?.amount ?? 0,
    counterparty: props.editing?.counterparty ?? '',
    description: props.editing?.description ?? '',
    submitImmediately: false,
    approveImmediately: false,
  },
})

const selectedFundId = computed(() => values.fundId || null)

const categoriesQuery = useQuery({
  queryKey: ['finance', 'fund-categories', selectedFundId],
  queryFn: () => fundsService.listCategories(selectedFundId.value!),
  enabled: computed(() => Boolean(selectedFundId.value)),
})

const categoryOptions = computed(() =>
  (categoriesQuery.data.value ?? [])
    .filter(
      (cat) =>
        cat.isActive &&
        cat.fundId === values.fundId &&
        cat.direction === values.direction,
    )
    .map((cat) => ({
      value: cat.id,
      label: `${cat.code} - ${cat.name}`,
    })),
)

const proofFile = ref<File | null>(null)
const proofError = ref<string | null>(null)
const confirmOverBudget = ref(false)
const submitCheckboxId = useId()
const approveCheckboxId = useId()
const overBudgetCheckboxId = useId()

watch(
  () => [values.fundId, values.direction] as const,
  async ([nextFund, nextDir], [prevFund, prevDir]) => {
    if (nextDir === 'INFLOW') {
      setFieldValue('submitImmediately', false)
      setFieldValue('approveImmediately', false)
    }
    if (nextFund === prevFund && nextDir === prevDir) return
    await nextTick()
    const loaded = categoriesQuery.data.value ?? []
    if (
      values.categoryId &&
      (nextFund !== prevFund ||
        (loaded.length > 0 &&
          !categoryOptions.value.some(
            (opt) => opt.value === values.categoryId,
          )))
    ) {
      setFieldValue('categoryId', '')
    }
  },
)

watch(defaultCashAccountId, (nextDefault) => {
  if (!props.editing && !values.cashAccountId && nextDefault) {
    setFieldValue('cashAccountId', nextDefault)
  }
})

function handleProofChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0]
  if (!selected) return
  const validationError = validateProofFileSelection(selected)
  if (validationError) {
    proofError.value = validationError
    proofFile.value = null
    input.value = ''
    return
  }
  proofError.value = null
  proofFile.value = selected
}

function clearProof() {
  proofFile.value = null
  proofError.value = null
}

function handleApproveToggle(checked: boolean | 'indeterminate') {
  const next = checked === true
  setFieldValue('approveImmediately', next)
  if (next) {
    setFieldValue('submitImmediately', false)
  }
}

const onSubmit = handleSubmit((form) => {
  if (proofError.value) return
  const counterparty = form.counterparty.trim() || null
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: {
        transactionDate: form.transactionDate,
        cashAccountId: form.cashAccountId,
        fundId: form.fundId,
        categoryId: form.categoryId,
        amount: Number(form.amount),
        counterparty,
        description: form.description.trim(),
      },
      proofFile: proofFile.value,
    })
    return
  }

  const isOutflow = form.direction === 'OUTFLOW'
  emit('create', {
    data: {
      direction: form.direction,
      transactionDate: form.transactionDate,
      cashAccountId: form.cashAccountId,
      fundId: form.fundId,
      categoryId: form.categoryId,
      amount: Number(form.amount),
      counterparty,
      description: form.description.trim(),
      submitImmediately:
        isOutflow && !form.approveImmediately ? form.submitImmediately : false,
      approveImmediately:
        isOutflow && props.canApprove ? form.approveImmediately : false,
      confirmOverBudget: confirmOverBudget.value,
    },
    proofFile: proofFile.value,
  })
})
</script>

<template>
  <form
    class="flex min-h-0 flex-1 flex-col"
    @submit.prevent="onSubmit"
  >
    <DialogBody class="grid gap-4 sm:grid-cols-2">
      <Alert
        v-if="errorMessage"
        variant="destructive"
        role="alert"
        class="sm:col-span-2"
      >
        <AlertDescription>{{ errorMessage }}</AlertDescription>
      </Alert>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="direction"
        label="Arah Transaksi"
        required
      >
        <Select
          :model-value="value"
          :disabled="Boolean(editing) || submitting"
          @update:model-value="handleChange"
        >
          <FormControl>
            <SelectTrigger class="w-full">
              <SelectValue />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem value="INFLOW">
              {{ CATEGORY_DIRECTION_LABELS.INFLOW }}
            </SelectItem>
            <SelectItem value="OUTFLOW">
              {{ CATEGORY_DIRECTION_LABELS.OUTFLOW }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingField>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="transactionDate"
        label="Tanggal Transaksi"
        required
        always-float
      >
        <FormControl>
          <DatePicker
            :model-value="value"
            allow-future-dates
            :disabled="submitting"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="cashAccountId"
        label="Akun Kas / Bank"
        required
        always-float
      >
        <FormControl>
          <AppCombobox
            :model-value="value"
            :options="cashAccountOptions"
            :disabled="submitting"
            placeholder="Pilih akun kas"
            data-testid="tx-cash-select"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="fundId"
        label="Pos Dana"
        required
        always-float
      >
        <FormControl>
          <AppCombobox
            :model-value="value"
            :options="operationalFundOptions"
            :disabled="submitting"
            placeholder="Pilih pos dana"
            data-testid="tx-fund-select"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="categoryId"
        label="Kategori Transaksi"
        required
        always-float
      >
        <FormControl>
          <AppCombobox
            :model-value="value"
            :options="categoryOptions"
            :disabled="!values.fundId || submitting"
            :placeholder="
              values.fundId
                ? 'Pilih kategori transaksi'
                : 'Pilih pos dana terlebih dahulu'
            "
            data-testid="tx-category-select"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ value, handleChange }"
        name="amount"
        label="Nominal"
        required
        always-float
      >
        <FormControl>
          <FormattedNumberInput
            :model-value="value"
            prefix="Rp "
            thousands
            numeric
            data-testid="tx-amount-input"
            :disabled="submitting"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="counterparty"
        label="Pihak Terkait (Opsional)"
        class="sm:col-span-2"
      >
        <FormControl>
          <Input
            v-bind="componentField"
            name="counterparty"
            :disabled="submitting"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="description"
        label="Uraian Transaksi"
        required
        class="sm:col-span-2"
      >
        <FormControl>
          <Textarea
            v-bind="componentField"
            name="description"
            rows="3"
            :disabled="submitting"
          />
        </FormControl>
      </FloatingField>

      <TransactionProofField
        :file-name="proofFile?.name ?? editing?.proofFile?.originalName ?? null"
        :clearable="Boolean(proofFile)"
        :error-message="proofError"
        :disabled="submitting"
        @change="handleProofChange"
        @clear="clearProof"
      />

      <div
        v-if="
          !editing &&
          values.direction === 'OUTFLOW' &&
          (canSubmit || canApprove)
        "
        class="space-y-2 rounded-md border px-3 py-2 sm:col-span-2"
      >
        <div
          v-if="canSubmit"
          class="flex items-center gap-2"
        >
          <Checkbox
            :id="submitCheckboxId"
            :model-value="values.submitImmediately"
            :disabled="values.approveImmediately || submitting"
            data-testid="submit-immediately-checkbox"
            @update:model-value="
              (val) => setFieldValue('submitImmediately', val === true)
            "
          />
          <Label
            :for="submitCheckboxId"
            class="cursor-pointer font-normal"
          >
            Simpan &amp; Ajukan Persetujuan
          </Label>
        </div>

        <div
          v-if="canApprove"
          class="flex items-center gap-2"
        >
          <Checkbox
            :id="approveCheckboxId"
            :model-value="values.approveImmediately"
            :disabled="submitting"
            data-testid="approve-immediately-checkbox"
            @update:model-value="handleApproveToggle"
          />
          <Label
            :for="approveCheckboxId"
            class="cursor-pointer font-normal"
          >
            Simpan &amp; Setujui Langsung
          </Label>
        </div>
      </div>

      <div
        v-if="overBudgetRequired"
        class="flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 sm:col-span-2"
      >
        <Checkbox
          :id="overBudgetCheckboxId"
          :model-value="confirmOverBudget"
          :disabled="submitting"
          @update:model-value="(val) => (confirmOverBudget = val === true)"
        />
        <Label
          :for="overBudgetCheckboxId"
          class="cursor-pointer font-normal"
        >
          Konfirmasi lanjutkan transaksi meskipun melebihi anggaran
        </Label>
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
        @click="emit('cancel')"
      >
        Batal
      </Button>
      <Button
        type="submit"
        :disabled="submitting"
        data-testid="submit-transaction-form"
      >
        {{ submitting ? 'Menyimpan...' : 'Simpan' }}
      </Button>
    </DialogFooter>
  </form>
</template>
