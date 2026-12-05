<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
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
import { Label } from '@mts241alikhlash/ui/label'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { todayIsoDate } from '../../shared/format'
import type {
  CashAccountItem,
  DepositSavingsPayload,
  StudentRefItem,
} from '../../shared/types'
import { depositSavingsSchema } from '../schemas/savingsSchemas'

const props = defineProps<{
  open: boolean
  students: StudentRefItem[]
  cashAccounts: CashAccountItem[]
  fixedUserId?: string
  fixedStudentLabel?: string
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: DepositSavingsPayload]
}>()

const openingBalanceId = useId()

const studentOptions = computed(() =>
  props.students.map((student) => ({
    value: student.userId,
    label: `${student.fullName?.trim() || student.nis} (${student.nis})`,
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

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: depositSavingsSchema,
  initialValues: {
    userId: props.fixedUserId ?? '',
    transactionDate: todayIsoDate(),
    cashAccountId: defaultCashAccountId.value,
    amount: 0,
    isOpeningBalance: false,
    note: '',
  },
})

watch(defaultCashAccountId, (nextDefault) => {
  if (props.open && !values.cashAccountId && nextDefault) {
    setFieldValue('cashAccountId', nextDefault, false)
  }
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    resetForm({
      values: {
        userId: props.fixedUserId ?? '',
        transactionDate: todayIsoDate(),
        cashAccountId: defaultCashAccountId.value,
        amount: 0,
        isOpeningBalance: false,
        note: '',
      },
    })
  },
  { immediate: true },
)

function handleStudentChange(nextValue: string | null | undefined) {
  setFieldValue('userId', nextValue ?? '')
}

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    userId: form.userId,
    transactionDate: form.transactionDate,
    cashAccountId: form.cashAccountId,
    amount: Number(form.amount),
    isOpeningBalance: form.isOpeningBalance,
    note: form.note?.trim() || null,
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="md"
      data-testid="savings-deposit-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Setor Tabungan Santri</DialogTitle>
        <DialogDescription>
          Catat setoran tabungan santri atau saldo awal migrasi tabungan per
          santri.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-3">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <div
            v-if="fixedUserId"
            class="rounded-md border bg-muted/30 px-3 py-2 text-control"
          >
            <p class="text-muted-foreground">Santri</p>
            <p class="font-medium text-foreground">
              {{ fixedStudentLabel || fixedUserId }}
            </p>
          </div>

          <FloatingField
            v-else
            v-slot="{ value }"
            name="userId"
            label="Santri"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="studentOptions"
                :disabled="submitting"
                placeholder="Cari nama atau NIS santri"
                data-testid="deposit-student-select"
                @update:model-value="handleStudentChange"
              />
            </FormControl>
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
                data-testid="deposit-date-input"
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
                data-testid="deposit-cash-account-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="amount"
            label="Nominal Setoran"
            required
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                prefix="Rp "
                thousands
                numeric
                :disabled="submitting"
                data-testid="deposit-amount-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-2">
            <div class="flex items-start gap-2 rounded-md border px-3 py-2">
              <Checkbox
                :id="openingBalanceId"
                :model-value="values.isOpeningBalance"
                :disabled="submitting"
                data-testid="deposit-opening-balance-checkbox"
                @update:model-value="
                  (val) => setFieldValue('isOpeningBalance', Boolean(val))
                "
              />
              <div class="space-y-0.5">
                <Label :for="openingBalanceId">
                  Catat sebagai Saldo Awal Tabungan (Migrasi Historis)
                </Label>
                <p class="text-control text-muted-foreground">
                  Gunakan hanya untuk saldo awal historis agar tidak tercatat
                  ganda di Saldo Awal Akuntansi.
                </p>
              </div>
            </div>

            <Alert
              v-if="values.isOpeningBalance"
              data-testid="savings-opening-balance-note"
            >
              <AlertDescription>
                Saldo awal tabungan dicatat sebagai mutasi OPENING_BALANCE pada
                subledger santri. Pastikan kas tabungan ini tidak dicatat ganda
                melalui menu Saldo Awal Akuntansi.
              </AlertDescription>
            </Alert>
          </div>

          <FloatingField
            v-slot="{ componentField }"
            name="note"
            label="Catatan (Opsional)"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="note"
                rows="2"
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
            data-testid="submit-deposit-button"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan Setoran' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
