<script setup lang="ts">
import { computed, watch } from 'vue'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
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
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { isOperationalFund, todayIsoDate } from '../../shared/format'
import type {
  CashAccountItem,
  CreateFundTransferPayload,
  FundItem,
} from '../../shared/types'
import { createFundTransferSchema } from '../schemas/transferSchema'

const props = defineProps<{
  open: boolean
  cashAccounts: CashAccountItem[]
  funds: FundItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: CreateFundTransferPayload]
}>()

const fundsById = computed(
  () => new Map(props.funds.map((fund) => [fund.id, fund])),
)

const cashAccountOptions = computed(() =>
  props.cashAccounts
    .filter((item) => item.isActive)
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

const operationalFundOptions = computed(() =>
  props.funds
    .filter((fund) => fund.isActive && isOperationalFund(fund))
    .map((fund) => ({
      value: fund.id,
      label: `${fund.code} - ${fund.name}`,
    })),
)

const schema = createFundTransferSchema(() => fundsById.value)

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    transferDate: todayIsoDate(),
    cashAccountId: '',
    fromFundId: '',
    toFundId: '',
    amount: 0,
    description: '',
  },
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    resetForm({
      values: {
        transferDate: todayIsoDate(),
        cashAccountId: '',
        fromFundId: '',
        toFundId: '',
        amount: 0,
        description: '',
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    transferDate: form.transferDate,
    cashAccountId: form.cashAccountId,
    fromFundId: form.fromFundId,
    toFundId: form.toFundId,
    amount: Number(form.amount),
    description: form.description.trim(),
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="fund-transfer-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Tambah Pindah Pos</DialogTitle>
        <DialogDescription>
          Pindahkan atau subsidikan saldo antar pos dana operasional.
        </DialogDescription>
      </DialogHeader>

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
            name="transferDate"
            label="Tanggal Pindah Pos"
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
                data-testid="ft-cash-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="fromFundId"
            label="Dari Pos Dana"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="operationalFundOptions"
                :disabled="submitting"
                placeholder="Pilih pos asal"
                data-testid="ft-from-fund-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="toFundId"
            label="Ke Pos Dana"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="operationalFundOptions"
                :disabled="submitting"
                placeholder="Pilih pos tujuan"
                data-testid="ft-to-fund-select"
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
            class="sm:col-span-2"
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                prefix="Rp "
                thousands
                numeric
                data-testid="ft-amount-input"
                :disabled="submitting"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="description"
            label="Uraian Pindah Pos"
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
            type="submit"
            :disabled="submitting"
            data-testid="submit-fund-transfer"
          >
            {{ submitting ? 'Memposting...' : 'Simpan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
